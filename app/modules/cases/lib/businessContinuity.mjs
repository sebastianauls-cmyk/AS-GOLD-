// Business continuity overview built exclusively from the persisted case, document
// and assessment records. No model predictions, inferred payments or legal advice.
// Read-only: source review and external communication always require human approval.
import { assessmentEvidence, currentAssessments } from './caseEvidence.mjs'

const label = entry => String(entry?.title || entry?.name || 'Ohne Bezeichnung').trim()
const identity = entry => String(entry?.id || '')
const date = value => {
  const ms = Date.parse(value || '')
  return Number.isFinite(ms) ? ms : 0
}

export function buildBusinessContinuity({ caseItem = {}, documents = [], assessments = [] } = {}) {
  const scopedDocuments = documents.filter(document =>
    document?.case_id === caseItem?.id && (!caseItem?.owner_id || document.owner_id === caseItem.owner_id))
  const scopedAssessments = assessments.filter(assessment =>
    assessment?.case_id === caseItem?.id && (!caseItem?.owner_id || assessment.owner_id === caseItem.owner_id))
  const active = currentAssessments(scopedAssessments)
  const records = active.map(assessment => ({
    assessment,
    ...assessmentEvidence(assessment, scopedDocuments)
  }))
  const unread = scopedDocuments.filter(document => !String(document.extracted_text || '').trim())
  const missing = records.filter(record => record.status === 'missing')
  const stale = records.filter(record => record.status === 'stale')
  const pending = records.filter(record => record.status === 'pending')
  const reviewed = records.filter(record => record.status === 'reviewed')
  const uncovered = scopedDocuments.filter(document =>
    !records.some(record => record.document?.id === document.id && record.status === 'reviewed'))
  const followups = active
    .filter(assessment => String(assessment.next_step || '').trim())
    .map(assessment => ({
      id: identity(assessment),
      title: label(assessment),
      action: String(assessment.next_step).trim(),
      sourceStatus: records.find(record => record.assessment === assessment)?.status || 'missing'
    }))
  const needsFollowup = active.filter(assessment =>
    assessment.traffic_light === 'red' && !String(assessment.next_step || '').trim())
  const history = [...scopedAssessments]
    .sort((a, b) => date(a.created_at) - date(b.created_at) || identity(a).localeCompare(identity(b)))
    .map(item => ({ id: identity(item), title: label(item), createdAt: item.created_at || null,
      supersedesId: item.supersedes_assessment_id || null,
      active: active.some(entry => entry.id === item.id) }))
  const issues = [
    ...unread.map(document => ({ type: 'unread', documentId: identity(document), title: label(document) })),
    ...missing.map(record => ({ type: 'missing_source', assessmentId: identity(record.assessment), title: label(record.assessment) })),
    ...stale.map(record => ({ type: 'stale_source', assessmentId: identity(record.assessment), documentId: identity(record.document), title: label(record.assessment) })),
    ...pending.map(record => ({ type: 'pending_review', assessmentId: identity(record.assessment), documentId: identity(record.document), title: label(record.assessment) })),
    ...uncovered.filter(document => !unread.includes(document)).map(document =>
      ({ type: 'uncovered', documentId: identity(document), title: label(document) })),
    ...needsFollowup.map(assessment => ({ type: 'no_next_step', assessmentId: identity(assessment), title: label(assessment) }))
  ]
  return {
    documentCount: scopedDocuments.length,
    assessmentCount: active.length,
    historicalAssessmentCount: history.length,
    reviewedCount: reviewed.length,
    uncoveredCount: uncovered.length,
    issues,
    followups,
    history,
    complete: scopedDocuments.length > 0 && active.length > 0 && issues.length === 0,
    // These are inspection states, not numerical truth probabilities.
    requiresHumanReview: issues.length > 0 || !scopedDocuments.length || !active.length
  }
}
