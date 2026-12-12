// Conservative document-based invoice/payment reconciliation suggestions.
// This module never posts accounting entries, marks invoices paid or writes data.
// Only explicit invoice numbers and labeled bank booking rows qualify.
const norm = value => String(value ?? '').trim()
const ref = value => norm(value).toLocaleUpperCase('de-DE').replace(/\s+/g,'')
const amount = raw => {
  const cleaned=norm(raw).replace(/\s/g,'')
  if(!/^-?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}$/.test(cleaned))return null
  const cents = cleaned.replace(/\./g,'').match(/^(-?)(\d+),(\d{2})$/)
  if(!cents)return null
  const result=(Number(cents[2])*100+Number(cents[3]))*(cents[1]?-1:1)
  return Number.isSafeInteger(result)?result:null
}
const invoiceNumber = /(?:Rechnungs(?:nummer|nr\.?)|Invoice\s*(?:No\.?|Number))\s*[:#]?\s*([A-Za-z0-9][A-Za-z0-9_./-]{2,50})/i
const invoiceTotal = /(?:Rechnungsbetrag|Gesamtbetrag|Zahlbetrag|Total\s*due)\s*[:=]?\s*(\d[\d.\s]*,\d{2})\s*(?:€|EUR)/i
// All three fields must be explicit on one row; free-form bank paragraphs
// are deliberately ignored rather than creating speculative transactions.
const bookingRow = /^\s*(?:Buchung|Booking)\s*:\s*(\d{2}\.\d{2}\.\d{4})\s*\|\s*([+-]?\d[\d.\s]*,\d{2})\s*(?:€|EUR)\s*\|\s*(?:Verwendungszweck|Reference)\s*:\s*(.+?)\s*$/i
// Narrow CSV support for statements with explicit, uniquely named columns.
// Quoted semicolons and escaped quote marks are handled; no heuristic columns.
function csvRows(text){
  const rows=[];let row=[],cell='',quoted=false
  for(let i=0;i<text.length;i++){
    const ch=text[i]
    if(ch==='"'){
      if(quoted && text[i+1]==='"'){cell+='"';i++}
      else quoted=!quoted
    }else if(ch===';'&&!quoted){row.push(cell);cell=''}
    else if((ch==='\n'||ch==='\r')&&!quoted){
      if(ch==='\r'&&text[i+1]==='\n')i++
      row.push(cell);if(row.some(value=>value.trim()))rows.push(row)
      row=[];cell=''
    }else cell+=ch
  }
  if(quoted)return []
  row.push(cell);if(row.some(value=>value.trim()))rows.push(row)
  return rows
}
function bankCsvEntries(doc){
  const rows=csvRows(String(doc.extracted_text||'').replace(/^\uFEFF/,''))
  if(rows.length<2)return []
  const headers=rows[0].map(value=>value.trim().toLocaleLowerCase('de-DE'))
  const find=names=>headers.findIndex(value=>names.includes(value))
  const dateIndex=find(['buchungstag','buchungsdatum','booking date'])
  const amountIndex=find(['betrag','amount'])
  const purposeIndex=find(['verwendungszweck','reference','buchungstext'])
  const currencyIndex=find(['währung','waehrung','currency'])
  if([dateIndex,amountIndex,purposeIndex].some(index=>index<0)||new Set([dateIndex,amountIndex,purposeIndex]).size!==3)return []
  return rows.slice(1).flatMap((row,index)=>{
    const date=norm(row[dateIndex]),money=amount(row[amountIndex]),purpose=norm(row[purposeIndex])
    if(!/^\d{2}\.\d{2}\.\d{4}$/.test(date)||money===null||money===0||!purpose)return []
    if(currencyIndex>=0 && norm(row[currencyIndex]).toUpperCase()!=='EUR')return []
    const references=[...purpose.matchAll(/\b[A-Za-z0-9][A-Za-z0-9_./-]{2,50}\b/g)].map(match=>ref(match[0]))
    return [{...docInfo(doc),line:index+2,date,amountCents:money,
      references:[...new Set(references)],evidence:row.join(';')}]
  })
}
const sameScope=(doc,caseItem)=>Boolean(caseItem?.id) && doc?.case_id===caseItem.id &&
  (!caseItem.owner_id || doc.owner_id===caseItem.owner_id)
const docInfo=doc=>({id:String(doc.id),title:norm(doc.title)||'Dokument',updatedAt:doc.updated_at||null})
export function extractReconciliationEntries({caseItem={},documents=[]}={}){
  const invoices=[],payments=[]
  for(const doc of documents.filter(entry=>sameScope(entry,caseItem))){
    if(!doc.id||!norm(doc.extracted_text))continue
    const text=String(doc.extracted_text),number=text.match(invoiceNumber),total=text.match(invoiceTotal)
    // An invoice requires BOTH explicit fields from the same document. No inferred total.
    if(number&&total&&amount(total[1])!==null&&amount(total[1])>0)
      invoices.push({...docInfo(doc),reference:ref(number[1]),amountCents:amount(total[1]),
        evidence:{number:number[0],amount:total[0]}})
    const csvBookings=bankCsvEntries(doc)
    if(csvBookings.length){payments.push(...csvBookings);continue}
    const lines=text.split(/\r?\n/)
    for(let line=0;line<lines.length;line++){
      const match=lines[line].match(bookingRow)
      if(!match)continue
      const value=amount(match[2]);if(value===null||value===0)continue
      const references=[...match[3].matchAll(/\b[A-Za-z0-9][A-Za-z0-9_./-]{2,50}\b/g)].map(m=>ref(m[0]))
      payments.push({...docInfo(doc),line:line+1,date:match[1],amountCents:value,
        references:[...new Set(references)],evidence:lines[line].trim()})
    }
  }
  return {invoices,payments}
}
export function reconcileInvoicePayments({caseItem={},documents=[]}={}){
  const {invoices,payments}=extractReconciliationEntries({caseItem,documents})
  const invoicesByReference=new Map()
  for(const invoice of invoices){
    const group=invoicesByReference.get(invoice.reference)||[]
    group.push(invoice);invoicesByReference.set(invoice.reference,group)
  }
  const findings=invoices.map(invoice=>{
    const candidates=payments.filter(payment=>payment.references.includes(invoice.reference))
    const duplicates=invoicesByReference.get(invoice.reference).length>1
    let status='no_reference_match'
    if(duplicates)status='duplicate_invoice_reference'
    else if(candidates.length>1)status='multiple_payments_review'
    else if(candidates.length===1 && Math.abs(candidates[0].amountCents)!==invoice.amountCents)status='amount_mismatch'
    else if(candidates.length===1)status='candidate_review'
    return {invoice,status,candidates,requiresReview:true}
  })
  const unassignedPayments=payments.filter(payment=>
    !invoices.some(invoice=>payment.references.includes(invoice.reference)))
  return {
    invoices, payments, findings, unassignedPayments,
    // These are candidates, never confirmed payments or a legal/accounting statement.
    confirmedMatches:0,
    summary:{
      invoices:invoices.length,bookings:payments.length,
      candidates:findings.filter(item=>item.status==='candidate_review').length,
      reviewNeeded:findings.filter(item=>item.status!=='candidate_review').length + unassignedPayments.length
    }
  }
}
