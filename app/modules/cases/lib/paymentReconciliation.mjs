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
const invoiceTotal = /(?:Rechnungsbetrag|Gesamtbetrag|Zahlbetrag|Total\s*due)\s*[:=]?\s*(\d[\d.\s]*,\d{2})\s*(?:€|EUR)\b?/i
// All three fields must be explicit on one row; free-form bank paragraphs
// are deliberately ignored rather than creating speculative transactions.
const bookingRow = /^\s*(?:Buchung|Booking)\s*:\s*(\d{2}\.\d{2}\.\d{4})\s*\|\s*([+-]?\d[\d.\s]*,\d{2})\s*(?:€|EUR)\s*\|\s*(?:Verwendungszweck|Reference)\s*:\s*(.+?)\s*$/i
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
