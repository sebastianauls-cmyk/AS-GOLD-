'use client'
import {useState} from 'react'
import {germanAuthorityRules} from '../../modules/cases/lib/germanAuthorityEvidenceRules.mjs'
const cats=[
 ['customs','Zoll / Finanzkontrolle Schwarzarbeit'],
 ['employment','Arbeitsverhältnis und tatsächlicher Einsatz'],
 ['payroll','Lohn und Gehalt'],
 ['social_insurance','Sozialversicherung / Meldungen'],
 ['tax','Finanzamt'],
 ['bookkeeping','Buchhaltung'],
 ['authority','Behördenanfrage allgemein']
]
const ruleDomains={customs:['customs','social_insurance','payroll','employment'],employment:['employment','social_insurance','payroll','customs'],
 payroll:['employment','payroll','social_insurance'],social_insurance:['employment','social_insurance','payroll'],
 tax:['payroll'],bookkeeping:['payroll'],authority:['customs','social_insurance','payroll']}
export default function ComplianceReviewGuide(){
 const [category,setCategory]=useState('customs')
 const [nonstart,setNonstart]=useState('unknown')
 const rules=germanAuthorityRules.filter(r=>ruleDomains[category]?.includes(r.domain))
 const ask=nonstart==='no'
  ?'Beschäftigungsaufnahme nachweislich ausgeblieben: Sofortmeldung/Stornierung und weitere Meldungen anhand der Originalbestätigungen überprüfen.'
  :nonstart==='yes'
  ?'Beschäftigung begonnen: Zeitraum, tatsächlich geleistete Arbeit, mögliche Entgeltansprüche und An-/Abmeldungen einzeln prüfen.'
  :'Ungeklärt, ob die Beschäftigung aufgenommen wurde: Vertrag, Einsatzplanung, Kommunikation, Zeiterfassung und Meldebelege abgleichen.'
 return <main style={{maxWidth:1000,margin:'0 auto',padding:'30px 18px 70px',fontFamily:'system-ui,sans-serif',color:'#152334'}}>
  <h1>ASH Workspace Gold – Prüfnachweise für Unternehmen</h1>
  <p>Neutrale Vorbereitung für Buchhaltung, Personal, Sozialversicherung, Finanzamt, Zoll und andere Behörden. Die Angaben dienen als Arbeits- und Prüfliste, nicht als verbindliche Rechtsbewertung. Es erfolgt keine Übermittlung.</p>
  <label style={{display:'block',margin:'20px 0'}}>Prüfbereich <select value={category} onChange={event=>setCategory(event.target.value)} style={{marginLeft:8,padding:8}}>{cats.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
  {['customs','employment','payroll','social_insurance'].includes(category)&&<section style={{padding:18,border:'1px solid #d5dbe2',borderRadius:12,marginBottom:20}}>
   <h2 style={{fontSize:18}}>Beispiel: Arbeitnehmer wurde angemeldet und kurz danach abgemeldet</h2>
   <label>Hat die Person tatsächlich die Arbeit aufgenommen? <select value={nonstart} onChange={event=>setNonstart(event.target.value)} style={{marginLeft:8,padding:8}}>
    <option value="unknown">Ungeklärt</option><option value="no">Nein, nachweislich nicht</option><option value="yes">Ja, Arbeit aufgenommen</option>
   </select></label>
   <p><strong>Zu prüfen:</strong> {ask}</p>
   <p><small>„Keine Stundenaufzeichnung“ ist kein Beweis für null Arbeitsstunden. „Kein Arbeitseinsatz“ ist nicht automatisch gleichbedeutend mit „kein Entgeltanspruch“.</small></p>
  </section>}
  <h2 style={{fontSize:20}}>Unterlagen und Prüffragen</h2>
  {rules.map(rule=><section key={rule.id} style={{padding:18,border:'1px solid #d5dbe2',borderRadius:12,marginBottom:12}}>
   <h3 style={{fontSize:17,marginTop:0}}>{rule.label}</h3>
   <p>{rule.review}</p>
   <ul>{rule.evidence.map(x=><li key={x}>{x}</li>)}</ul>
   <small>Anwendbarkeit: {rule.applicability}. <a href={rule.source} target="_blank" rel="noopener noreferrer">Rechts-/Behördenquelle</a></small>
  </section>)}
  <p><strong>Verbindlicher Workflow:</strong> Ungeklärte Tatsache → Originalnachweis → Begründung → fachliche Prüfung → unabhängige Freigabe → vorbereitete Korrektur/Antwort. Eine echte Meldung, Buchung oder E-Mail benötigt danach weiterhin eine eigene Versand-/Buchungsfreigabe.</p>
  <p><small>Bei konkreten Prüfungsanfragen sind Frist, Aktenzeichen, Rechtsgrundlage und angeforderter Umfang zu dokumentieren. Sensible Mitarbeiterunterlagen dürfen nur berechtigten Personen zugänglich gemacht werden.</small></p>
 </main>
}
