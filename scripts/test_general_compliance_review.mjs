import assert from 'node:assert/strict'
import {newReviewMatter,updateReviewMatter,reviewMatterIssues,generateAuthorityQuestions,
  reviewMatter,approveMatter,canPrepareExternalAction,prepareReviewedPacket} from '../app/modules/cases/lib/generalComplianceReview.mjs'
const draft=newReviewMatter({id:'m1',caseId:'c1',ownerId:'tenant1',domain:'customs',
 subjectId:'synthetic-employee-1',issue:'Reported employment but uncertain work start'})
assert.equal(draft.status,'draft')
assert.equal(generateAuthorityQuestions(draft).length>=6,true)
assert.throws(()=>reviewMatter(draft,{reviewer:'Checker',reviewedAt:'2026-12-12',note:'Checked records independently'}),/blocked/)
assert.throws(()=>updateReviewMatter(draft,{ownerId:'tenant2'}),/Protected/)
const sources=[
 {id:'contract',revision:'v1',locator:'page 1',reviewed:true},
 {id:'roster',revision:'v2',locator:'shift plan 1',reviewed:true},
 {id:'pay',revision:'v1',locator:'payroll 2',reviewed:true},
 {id:'social',revision:'v5',locator:'submission receipt',reviewed:true}
]
const observations=[
 {kind:'employment_status',date:'2026-11-27',value:'Contract start recorded',status:'supported',sourceId:'contract'},
 {kind:'actual_work',date:'2026-11-27',value:'No attendance confirmed, disputed',status:'disputed',sourceId:'roster'},
 {kind:'time_records',date:'2026-11-27',value:'No timesheet presented yet',status:'unknown',sourceId:''},
 {kind:'payroll',date:'2026-11-30',value:'Payroll period requires review',status:'reported',sourceId:'pay'},
 {kind:'payment',date:'2026-11-30',value:'Transfer still not verified',status:'unknown',sourceId:''},
 {kind:'social_reporting',date:'2026-11-27',value:'Sofortmeldung submitted',status:'supported',sourceId:'social'}
]
let item=updateReviewMatter(draft,{observations,sources,proposedAction:'request_evidence',
 reason:'Employer must establish whether the employee actually began work and preserve all reporting and timesheet records.'})
assert.deepEqual(reviewMatterIssues(item),[])
assert.ok(generateAuthorityQuestions(item).some(x=>x.code==='notification_not_work'))
assert.ok(generateAuthorityQuestions(item).some(x=>x.code==='time_records'))
const versions=Object.fromEntries(sources.map(x=>[x.id,x.revision]))
assert.throws(()=>reviewMatter(item,{reviewer:'First',reviewedAt:'2026-12-12',
 note:'Reviewed the source documents',currentSourceRevisions:{...versions,social:'v6'}}),/Stale/)
const reviewed=reviewMatter(item,{reviewer:'First',reviewedAt:'2026-12-12',
 note:'Checked the filed notice against existing payroll records.',currentSourceRevisions:versions})
assert.throws(()=>updateReviewMatter(reviewed,{reason:'Override'}),/cannot be modified/)
assert.throws(()=>approveMatter(reviewed,{approver:'First',approvedAt:'2026-12-12',
 reason:'Reviewed the proposed follow up.',currentSourceRevisions:versions}),/Independent/)
const approved=approveMatter(reviewed,{approver:'Second',approvedAt:'2026-12-12',
 reason:'Approved preparation of an evidence request, not any filing.',currentSourceRevisions:versions})
assert.equal(canPrepareExternalAction(approved,versions),true)
assert.equal(canPrepareExternalAction(approved,{...versions,contract:'v2'}),false)
assert.equal(prepareReviewedPacket(approved,versions).deliveryStatus,'NOT_SENT')
assert.throws(()=>prepareReviewedPacket({...approved,reason:'changed after approval'},versions),/Not approved/)
assert.throws(()=>prepareReviewedPacket(approved,{...versions,roster:'v3'}),/Not approved/)
const missing=updateReviewMatter(draft,{observations:[{...observations[0],sourceId:'missing'}],
 sources,proposedAction:'clarify',reason:'There is insufficient reliable evidence and this discrepancy must be checked.'})
assert.ok(reviewMatterIssues(missing).includes('unreviewed_assertion'))
console.log('General compliance: customs, work vs registration, source revision lock and independent approval passed.')
