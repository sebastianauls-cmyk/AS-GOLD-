// Three reproducible, synthetic end-to-end pilots for the AS Workspace Germany MVP.
// No personal records, customer data, Sage writes or authority communications.
import assert from 'node:assert/strict'
import {matchSageBankExports} from '../app/modules/cases/lib/sageBankReconciliation.mjs'
import {reconcileInvoicePayments} from '../app/modules/cases/lib/paymentReconciliation.mjs'
import {buildBusinessContinuity} from '../app/modules/cases/lib/businessContinuity.mjs'
import {newReviewMatter,updateReviewMatter,generateAuthorityQuestions,
  reviewMatterIssues,reviewMatter,approveMatter,canPrepareExternalAction,
  prepareReviewedPacket} from '../app/modules/cases/lib/generalComplianceReview.mjs'
const results=[]
// Pilot 1 – Bank/Sage postings must reconcile by multiset, NOT by totals or a single match.
const bankCSV=[
 'Index,Auftragskonto,Buchungstag,Valutadatum,Buchungstext,Verwendungszweck,Glaeubiger ID,Mandatsreferenz,Kundenreferenz (End-to-End),Sammlerreferenz,Lastschrift Ursprungsbetrag,Auslagenersatz Ruecklastschrift,Beguenstigter/Zahlungspflichtiger,Kontonummer/IBAN,BIC (SWIFT-Code),Betrag,Waehrung,Info,Kategorie',
 '0,MUSTER,2025-06-02 00:00:00,2025-06-02 00:00:00,BUCHUNG,Rechnung 101,,,,,,,Musterkunde,,,1000.00,EUR,Umsatz gebucht,',
 '1,MUSTER,2025-06-02 00:00:00,2025-06-02 00:00:00,BUCHUNG,Rechnung 102,,,,,,,Musterkunde,,,1000.00,EUR,Umsatz gebucht,',
 '2,MUSTER,2025-06-03 00:00:00,2025-06-03 00:00:00,BUCHUNG,Stornierte Miete,,,,,,,Mustervermieter,,,-300.00,EUR,Umsatz gebucht,',
 '3,MUSTER,2025-06-04 00:00:00,2025-06-04 00:00:00,BUCHUNG,Erstattung,,,,,,,Mustervermieter,,,300.00,EUR,Umsatz gebucht,'
].join('\n')
const journalCSV=[
 'Index,Buchungsjournal,Datum,TAN,Nummer,Konto,Personenkonto,Gegenkonto,Buchungstext,Dokumentdatum,Dokumentnummer,Währung,Soll,Haben',
 '0,FIN - Finanzen,02.06.2025,1,0,1200 - Bank,,1509 - Verrechnung,Test,02.06.2025,Muster-1,EUR,1000,0',
 '1,FIN - Finanzen,03.06.2025,2,0,1200 - Bank,,1509 - Verrechnung,Test,03.06.2025,Muster-2,EUR,0,300'
].join('\n')
const bank=matchSageBankExports({year:2025,bankCsv:bankCSV,sageCsv:journalCSV})
assert.equal(bank.bankCount,4)
assert.equal(bank.sageCount,2)
assert.equal(bank.missingCount,2)
assert.equal(bank.unmatchedNetCents,130000)
assert.deepEqual(bank.missingInSage.map(x=>x.sourceLine),[3,5])
assert.equal(bank.confirmedAccountingEntries,0)
results.push({pilot:'bank_sage',expected:'Two unposted transactions remain despite duplicate amount and refund pair',pass:true,readOnly:true})
// Pilot 2 – Candidate invoice payment never silently confirms posting.
const caseItem={id:'case-synthetic',owner_id:'tenant-synthetic'}
const invoice={id:'invoice-a',case_id:caseItem.id,owner_id:caseItem.owner_id,title:'Rechnung',
 extracted_text:'Rechnungsnummer: RG-2026-004\nGesamtbetrag: 1.200,00 EUR'}
const statement={id:'statement-a',case_id:caseItem.id,owner_id:caseItem.owner_id,title:'Kontoauszug',
 extracted_text:'Buchung: 04.12.2026 | -900,00 EUR | Verwendungszweck: RG-2026-004'}
const payments=reconcileInvoicePayments({caseItem,documents:[invoice,statement]})
assert.equal(payments.findings[0].status,'amount_mismatch')
assert.equal(payments.confirmedMatches,0)
const unrelated={...invoice,id:'foreign',owner_id:'other-tenant'}
assert.equal(reconcileInvoicePayments({caseItem,documents:[invoice,statement,unrelated]}).invoices.length,1)
results.push({pilot:'cross_document_payment',expected:'Detect mismatch and block unproved paid status, enforce tenant boundary',pass:true,readOnly:true})
// Pilot 3 – Authority/workforce sources kept separate by date, type and review status.
const source={id:'synthetic-july-report',revision:'v1',locator:'fictitious report page 1',reviewed:true}
const authority=newReviewMatter({id:'m1',caseId:'case-synthetic',ownerId:'tenant-synthetic',
 domain:'customs',subjectId:'person-synthetic',issue:'Employment reporting and actual attendance in conflict'})
const obs=[
 ['employment_status','2026-07-23','First trial day reported by customer','reported',''],
 ['actual_work','2026-07-23','Working time alleged, unconfirmed','disputed',''],
 ['time_records','2026-07-23','No contemporaneous timesheet furnished','unknown',''],
 ['payroll','2026-07-31','July payroll unverified','unknown',''],
 ['payment','2026-07-31','July payment unverified','unknown',''],
 ['social_reporting','2026-11-24','November filing relates to another period','supported',source.id]
].map(([kind,date,value,status,sourceId])=>({kind,date,value,status,sourceId}))
const matter=updateReviewMatter(authority,{sources:[source],observations:obs,proposedAction:'request_evidence',
 reason:'Different reporting and work dates require distinct contemporaneous proof before any claim is confirmed.'})
assert.deepEqual(reviewMatterIssues(matter),[])
const questions=generateAuthorityQuestions(matter)
assert.ok(questions.some(x=>x.code==='time_records'))
assert.ok(questions.some(x=>x.code==='actual_work'))
assert.ok(questions.some(x=>x.code==='payroll'))
assert.equal(matter.observations.find(x=>x.kind==='employment_status').status,'reported')
assert.throws(()=>reviewMatter(matter,{reviewer:'Checker',reviewedAt:'2026-12-12',
 note:'Reviewed the documents and unresolved facts',currentSourceRevisions:{[source.id]:'v2'}}),/Stale/)
const reviewed=reviewMatter(matter,{reviewer:'Checker',reviewedAt:'2026-12-12',
 note:'Document period differs from claimed incident date; evidence gaps remain.',currentSourceRevisions:{[source.id]:'v1'}})
assert.throws(()=>approveMatter(reviewed,{approver:'Checker',approvedAt:'2026-12-12',
 reason:'Independent review already completed',currentSourceRevisions:{[source.id]:'v1'}}),/Independent/)
const approved=approveMatter(reviewed,{approver:'Approver',approvedAt:'2026-12-12',
 reason:'Only a request for evidence is cleared, not an external filing.',
 currentSourceRevisions:{[source.id]:'v1'}})
assert.equal(canPrepareExternalAction(approved,{[source.id]:'v1'}),true)
assert.equal(prepareReviewedPacket(approved,{[source.id]:'v1'}).deliveryStatus,'NOT_SENT')
assert.equal(canPrepareExternalAction(approved,{[source.id]:'v2'}),false)
// Change in factual source invalidates existing assessment.
const d={id:'doc-1',case_id:caseItem.id,owner_id:caseItem.owner_id,title:'Fictitious bank record',
 extracted_text:'Fictitious balance',updated_at:'2026-12-01T10:00:00Z'}
const assessment={id:'a1',case_id:caseItem.id,owner_id:caseItem.owner_id,title:'Balance review',
 traffic_light:'yellow',next_step:'Check source revision',source_document_id:d.id,
 source_document_updated_at:d.updated_at,source_locator:'page 1',source_excerpt:'Fictitious balance',
 source_reviewed_at:'2026-12-01T11:00:00Z'}
const continuity=buildBusinessContinuity({caseItem,documents:[{...d,updated_at:'2026-12-02T10:00:00Z'}],assessments:[assessment]})
assert.ok(continuity.issues.some(x=>x.type==='stale_source'))
assert.equal(continuity.complete,false)
results.push({pilot:'authority_and_source_revision',expected:'Do not infer work from filing; mark missing evidence; block stale approval and sending',pass:true,readOnly:true})
assert.equal(results.length,3)
console.log('DE_MVP_PILOTS='+JSON.stringify(results))
