// Read-only Sage/Bank matching for exported CSV data.
// Intentionally no database write, posting, journal repair or identity inference.
function parseCsv(text){
  const rows=[];let row=[],cell='',quoted=false
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(c==='"'){if(quoted && text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
    else if(c===','&&!quoted){row.push(cell);cell=''}
    else if((c==='\n'||c==='\r')&&!quoted){
      if(c==='\r'&&text[i+1]==='\n')i++
      row.push(cell);if(row.some(x=>x.trim()))rows.push(row)
      row=[];cell=''
    }else cell+=c
  }
  if(quoted)return []
  row.push(cell);if(row.some(x=>x.trim()))rows.push(row)
  return rows
}
function records(text){
  const rows=parseCsv(String(text||'').replace(/^\uFEFF/,''))
  if(!rows.length)return []
  const headers=rows[0].map(x=>x.trim())
  return rows.slice(1).map((cells,index)=>{
    const record={__line:index+2}
    for(let i=0;i<headers.length;i++)record[headers[i]]=cells[i]??''
    return record
  })
}
function cents(value){
  const raw=String(value??'').trim().replace(/\s/g,'')
  if(!/^-?\d+(?:\.\d{1,2})?$/.test(raw))return null
  const sign=raw.startsWith('-')?-1:1
  const [whole,fraction='']=raw.replace(/^-/, '').split('.')
  const result=sign*(Number(whole)*100+Number(fraction.padEnd(2,'0')))
  return Number.isSafeInteger(result)?result:null
}
function date(value){
  const text=String(value||'').trim()
  if(/^\d{4}-\d{2}-\d{2}(?: .*)?$/.test(text))return text.slice(0,10)
  const m=text.match(/^(\d{2})\.(\d{2})\.(\d{4})$/)
  return m?m[3]+'-'+m[2]+'-'+m[1]:null
}
const k=(d,amount)=>d+'#'+amount
export function matchSageBankExports({bankCsv='',sageCsv='',year,bankAccount='1200'}={}){
  if(![2024,2025,2026].includes(Number(year)))throw new Error('Unsupported year')
  const bank=records(bankCsv).flatMap(row=>{
    const d=date(row.Buchungstag),v=cents(row.Betrag)
    if(!d||!d.startsWith(String(year))||v===null||String(row.Waehrung||row.Währung||'EUR').trim()!=='EUR')return []
    return [{date:d,cents:v,sourceLine:row.__line,reference:row.Verwendungszweck||'',counterparty:row['Beguenstigter/Zahlungspflichtiger']||''}]
  })
  const sage=records(sageCsv).flatMap(row=>{
    if(!String(row.Konto||'').startsWith(bankAccount+' -')||String(row.Buchungsjournal||'').startsWith('SVO'))return []
    const d=date(row.Datum),debit=cents(row.Soll),credit=cents(row.Haben)
    if(!d||!d.startsWith(String(year))||debit===null||credit===null)return []
    return [{date:d,cents:debit-credit,sourceLine:row.__line,tan:row.TAN||'',sourceReference:row.Dokumentnummer||''}]
  })
  const indexed=new Map()
  for(const entry of sage){const key=k(entry.date,entry.cents),list=indexed.get(key)||[];list.push(entry);indexed.set(key,list)}
  const matched=[],missingInSage=[]
  for(const entry of bank){
    const key=k(entry.date,entry.cents),list=indexed.get(key)
    if(list?.length)matched.push({bank:entry,sage:list.shift(),kind:'date_amount_candidate'})
    else missingInSage.push(entry)
  }
  const unmatchedSage=[...indexed.values()].flat()
  const sum=entries=>entries.reduce((total,x)=>total+x.cents,0)
  return {
    year:Number(year),bankCount:bank.length,sageCount:sage.length,matchedCount:matched.length,
    missingCount:missingInSage.length,unmatchedSageCount:unmatchedSage.length,
    bankNetCents:sum(bank),sageNetCents:sum(sage),unmatchedNetCents:sum(missingInSage)-sum(unmatchedSage),
    matched,missingInSage,unmatchedSage,
    reviewRequired:true,
    confirmedAccountingEntries:0
  }
}
