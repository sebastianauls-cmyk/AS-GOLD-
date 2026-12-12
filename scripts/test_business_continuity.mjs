import assert from 'node:assert/strict'
import { buildBusinessContinuity } from '../app/modules/cases/lib/businessContinuity.mjs'

const caseItem = { id: 'case-1', owner_id: 'owner-1' }
const document = { id: 'doc-1', case_id: 'case-1', owner_id: 'owner-1',
  title: 'Rechnung Januar', extracted_text: 'Rechnung für Januar 120,00 EUR',
  updated_at: '2026-12-01T10:00:00Z' }
const assessment = { id: 'assessment-1', case_id: 'case-1', owner_id: 'owner-1',
  title: 'Rechnungsprüfung', traffic_light: 'yellow', next_step: 'Betrag kontrollieren',
  source_document_id: 'doc-1', source_document_updated_at: document.updated_at,
  source_locator: 'Seite 1', source_excerpt: '120,00 EUR',
  source_reviewed_at: '2026-12-01T11:00:00Z' }
const isolated = buildBusinessContinuity({ caseItem, documents: [document,
  {...document, id:'foreign', owner_id:'owner-2'}],
  assessments: [assessment, {...assessment,id:'foreign-a',owner_id:'owner-2'}] })
assert.equal(isolated.documentCount, 1)
assert.equal(isolated.assessmentCount, 1)
assert.equal(isolated.reviewedCount, 1)
assert.equal(isolated.complete, true)
assert.equal(isolated.requiresHumanReview, false)
assert.equal(isolated.followups[0].action, 'Betrag kontrollieren')

const revised = {...assessment, id:'assessment-2', supersedes_assessment_id:'assessment-1',
  source_document_updated_at: '2026-11-01T00:00:00Z', source_reviewed_at: '2026-12-02T00:00:00Z'}
const newerDoc = {...document, id:'doc-2', title:'Neuer Kontoauszug', extracted_text:'Neue Zahlung'}
const changed = buildBusinessContinuity({caseItem,documents:[document,newerDoc],
  assessments:[assessment,revised]})
assert.equal(changed.assessmentCount,1,'superseded findings may not be current')
assert.equal(changed.historicalAssessmentCount,2,'history must not be erased')
assert.ok(changed.history.some(entry=>entry.id==='assessment-1'&&!entry.active))
assert.ok(changed.issues.some(entry=>entry.type==='stale_source'))
assert.ok(changed.issues.some(entry=>entry.type==='uncovered'&&entry.documentId==='doc-2'))
assert.equal(changed.complete,false)

const unread = buildBusinessContinuity({caseItem,documents:[{...document,extracted_text:''}],
  assessments:[{...assessment,source_reviewed_at:null,next_step:'' ,traffic_light:'red'}]})
assert.ok(unread.issues.some(entry=>entry.type==='unread'))
assert.ok(unread.issues.some(entry=>entry.type==='pending_review'))
assert.ok(unread.issues.some(entry=>entry.type==='no_next_step'))
assert.equal(unread.complete,false)

const noEvidence=buildBusinessContinuity({caseItem,documents:[],assessments:[]})
assert.equal(noEvidence.complete,false)
assert.equal(noEvidence.requiresHumanReview,true)

import fs from 'node:fs'
const ui = fs.readFileSync(new URL('../app/modules/cases/CaseCompletionPanels.js', import.meta.url), 'utf8')
assert.match(ui, /data-business-continuity="read-only"/)
assert.match(ui, /<BusinessContinuityPanel language=\{language\}/)
assert.match(ui, /buildBusinessContinuity\(\{caseItem:item\|\|\{\},documents,assessments\}\)/)
assert.doesNotMatch(ui, /data-business-continuity="read-only"[\\s\\S]*?supabase\\.from\(/)

console.log('Business continuity: isolation, evidence revisions, open questions and history passed.')
