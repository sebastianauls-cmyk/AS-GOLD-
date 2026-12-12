'use client'

import {useState} from 'react'
import {matchSageBankExports} from '../../modules/cases/lib/sageBankReconciliation.mjs'

const CARD={border:'1px solid #d5dbe2',borderRadius:12,padding:20,background:'#fff'}
const heading={fontWeight:700,fontSize:18,margin:'0 0 12px'}
const formatCents=cents=>(cents/100).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'

export default function SageBankAbgleich(){
  const [year,setYear]=useState('2025')
  const [bankFile,setBankFile]=useState(null)
  const [sageFile,setSageFile]=useState(null)
  const [result,setResult]=useState(null)
  const [error,setError]=useState('')
  const [working,setWorking]=useState(false)
  const [filter,setFilter]=useState('')
  async function checkFile(file){
    if(!file || !/\.csv$/i.test(file.name))throw Error('Bitte eine CSV-Datei auswählen.')
    if(file.size>10*1024*1024)throw Error('Maximal 10 MB je Datei.')
    return file.text()
  }
  async function reconcile(event){
    event.preventDefault()
    if(working)return
    setWorking(true);setError('');setResult(null)
    try{
      const [bankCsv,sageCsv]=await Promise.all([checkFile(bankFile),checkFile(sageFile)])
      const report=matchSageBankExports({year:Number(year),bankCsv,sageCsv})
      if(!report.bankCount||!report.sageCount)throw Error('Keine gültigen Bank- bzw. Sage-Zeilen für das Jahr erkannt. Prüfen Sie die CSV-Spalten und den Export.')
      setResult(report)
    }catch(err){setError(err?.message||'Dateien konnten nicht gelesen werden.')}
    finally{setWorking(false)}
  }
  const visible=(result?.missingInSage||[]).filter(row=>
    [row.date,row.reference,row.counterparty,String(row.cents/100)].join(' ').toLocaleLowerCase('de-DE').includes(filter.toLocaleLowerCase('de-DE')))
  return <main style={{maxWidth:1040,margin:'0 auto',padding:'32px 16px 70px',fontFamily:'system-ui,sans-serif',color:'#152233'}}>
    <h1 style={{fontSize:28,marginBottom:8}}>Sage und Bank – kaufmännischer Abgleich</h1>
    <p>Vergleichen Sie Konto 1200 im Sage-Journal mit einem Sparkassen-Bankexport. Dies ist eine lokale Lese- und Prüfoberfläche: Dateien bleiben im Browser, es werden keine Buchungen angelegt und keine Daten versendet.</p>
    <form onSubmit={reconcile} style={{...CARD,display:'grid',gap:15}}>
      <div><label htmlFor="fyear">Geschäftsjahr</label> <select id="fyear" value={year} onChange={e=>setYear(e.target.value)}>{[2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}</select></div>
      <label>Bankexport (.csv, Komma-Trennung mit Spalten „Buchungstag“, „Betrag“, „Waehrung“)
        <input style={{display:'block',marginTop:8}} type="file" accept=".csv,text/csv" onChange={e=>setBankFile(e.target.files?.[0]||null)} required/>
      </label>
      <label>Sage-Buchungsjournal (.csv, Spalten „Datum“, „Konto“, „Soll“, „Haben“)
        <input style={{display:'block',marginTop:8}} type="file" accept=".csv,text/csv" onChange={e=>setSageFile(e.target.files?.[0]||null)} required/>
      </label>
      <button type="submit" disabled={working||!bankFile||!sageFile} style={{padding:12,borderRadius:8,cursor:'pointer'}}>{working?'Prüfung läuft …':'Bank und Sage lokal vergleichen'}</button>
      {error&&<p role="alert" style={{color:'#a02020'}}>{error}</p>}
    </form>
    {result&&<div style={{marginTop:24,display:'grid',gap:16}}>
      <section style={CARD}><h2 style={heading}>Abgleich {year}</h2>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:12}}>
          {[['Bankbewegungen',result.bankCount],['Sage-Bankzeilen',result.sageCount],['Datum/Betrag-Treffer',result.matchedCount],['Noch nicht gefunden',result.missingCount],['Sage ohne Banktreffer',result.unmatchedSageCount]].map(([label,value])=><div key={label}><div style={{fontSize:13,color:'#536579'}}>{label}</div><strong style={{fontSize:23}}>{value}</strong></div>)}
        </div>
        <p>Bank-Netto: <b>{formatCents(result.bankNetCents)}</b> · Sage-Netto (ohne Anfangsvortrag): <b>{formatCents(result.sageNetCents)}</b> · Differenz: <b>{formatCents(result.unmatchedNetCents)}</b>.</p>
        <p><small>Gleiches Datum und gleicher Betrag sind nur ein Vergleichstreffer, kein Nachweis der richtigen Kontierung, Belegzuordnung oder Zahlungspflicht. Originale müssen vor einer Freigabe geprüft werden.</small></p>
      </section>
      <section style={CARD}><h2 style={heading}>Bankbewegungen ohne Sage-Treffer ({result.missingCount})</h2>
        <label>Filtern <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Datum, Zweck oder Empfänger" style={{padding:8,marginLeft:8,maxWidth:'100%'}}/></label>
        <div style={{overflowX:'auto',maxHeight:520,marginTop:12}}><table style={{borderCollapse:'collapse',width:'100%'}}>
          <thead><tr>{['Bank-CSV-Zeile','Datum','Betrag','Empfänger','Verwendungszweck'].map(key=><th key={key} style={{textAlign:'left',padding:8,borderBottom:'2px solid #d5dbe2'}}>{key}</th>)}</tr></thead>
          <tbody>{visible.map((row,index)=><tr key={row.sourceLine+'-'+index}>
            {[row.sourceLine,row.date,formatCents(row.cents),row.counterparty,row.reference].map((value,i)=><td key={i} style={{padding:8,borderBottom:'1px solid #e8ebef',overflowWrap:'anywhere'}}>{value}</td>)}
          </tr>)}</tbody>
        </table></div>
      </section>
    </div>}
  </main>
}
