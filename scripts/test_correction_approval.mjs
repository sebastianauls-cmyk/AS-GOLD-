import assert from 'node:assert/strict'
import {createCorrectionDraft,editCorrectionDraft,submitCorrectionForReview,approveCorrection,
  rejectCorrection,canExportCorrection,approvedCorrectionExport} from '../app/modules/cases/lib/correctionApproval.mjs'

const source={caseId:'case-1',ownerId:'tenant-1',bankLine:27,sourceDocumentId:'bank-csv-1',
  sourceRevision:'revision-v1',bankDate:'2025-12-30',bankCents:-182094}
const original=createCorrectionDraft(source)
assert.equal(original.status,'draft')
assert.equal(canExportCorrection(original,{sourceRevision:'revision-v1'}),false)
assert.throws(()=>approvedCorrectionExport([original],{'bank-csv-1':'revision-v1'}),/blocked/)
assert.throws(()=>editCorrectionDraft(original,{ownerId:'tenant-2'}),/protected/)
let draft=editCorrectionDraft(original,{sollAccount:'4210',habenAccount:'1200',
  reason:'Abgleich Mietbeleg und Bankbewegung; wirtschaftliche Zuordnung noch separat freigegeben.',
  evidenceReference:'Beleg Mietrechnung 2025-12; Original-Bank-CSV Zeile 27',
  economicOwner:'Musterbetrieb GmbH',vatTreatment:'no_vat'})
assert.throws(()=>submitCorrectionForReview(draft,{reviewer:'Pruefer 1',reviewedAt:'2026-12-12',
  sourceRevision:'revision-v2',reviewNote:'Beleg und Buchung verglichen'}),/stale/)
const reviewed=submitCorrectionForReview(draft,{reviewer:'Pruefer 1',reviewedAt:'2026-12-12',
  sourceRevision:'revision-v1',reviewNote:'Beleg und Bankdatum anhand der Originalunterlagen verglichen.'})
assert.equal(reviewed.status,'reviewed')
assert.throws(()=>approveCorrection(reviewed,{approver:'Pruefer 1',approvedAt:'2026-12-12',
  approvalReason:'Die Korrektur ist anhand der Originale freigegeben.',sourceRevision:'revision-v1'}),/cannot be approver/)
assert.throws(()=>approveCorrection({...reviewed,amountCents:190000},{approver:'Freigeber',
  approvedAt:'2026-12-12',approvalReason:'Buchung stimmt mit dem Originalbeleg überein.',sourceRevision:'revision-v1'}),/invalid/)
const approved=approveCorrection(reviewed,{approver:'Freigeber',approvedAt:'2026-12-12',
 approvalReason:'Geprüften Vorschlag für die gesonderte Sage-Buchungsvorbereitung freigeben.',
 sourceRevision:'revision-v1'})
assert.equal(canExportCorrection(approved,{sourceRevision:'revision-v1'}),true)
assert.equal(canExportCorrection(approved,{sourceRevision:'revision-v2'}),false)
const output=approvedCorrectionExport([approved],{'bank-csv-1':'revision-v1'})
assert.match(output,/4210/)
assert.match(output,/approved for review export only/i)
assert.throws(()=>approvedCorrectionExport([approved,original],{'bank-csv-1':'revision-v1'}),/blocked/)
assert.throws(()=>approvedCorrectionExport([approved],{'bank-csv-1':'revision-v2'}),/blocked/)
assert.equal(canExportCorrection({...approved,reason:'Malicious later edit'},{sourceRevision:'revision-v1'}),false)
const rejected=rejectCorrection(approved,{actor:'Auditor',note:'Originalbeleg widerspricht vorgeschlagener Kontierung',date:'2026-12-12'})
assert.equal(canExportCorrection(rejected,{sourceRevision:'revision-v1'}),false)
assert.throws(()=>approveCorrection(rejected,{approver:'A',approvedAt:'2026-12-12',approvalReason:'Test',sourceRevision:'revision-v1'}))
assert.throws(()=>submitCorrectionForReview(original,{reviewer:'P',reviewedAt:'2026-12-12',
  reviewNote:'Keine Belegprüfung ausgeführt',sourceRevision:'revision-v1'}),/Incomplete/)
assert.equal(original.amountCents,182094)
console.log('Correction approval: source lock, accounts, rationale, four-eyes review, revocation and export gate passed.')
