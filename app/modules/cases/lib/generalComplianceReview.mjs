// Generic compliance evidence-review workflow, vendor-neutral and non-advisory.
// Only documented facts are "verified"; never infer employment or payment from a filing.
// This module generates human review tasks only. No external submissions or postings.
const clean=x=>String(x??'').trim()
const date=x=>/^\d{4}-\d{2}-\d{2}$/.test(clean(x))
const domains=new Set(['bookkeeping','tax','payroll','employment','social_insurance','customs','contract','insurance','authority','other'])
const actions=new Set(['clarify','request_evidence','propose_correction','prepare_response','no_change'])
const states=new Set(['supported','reported','disputed','unknown'])
const validSource=s=>clean(s?.id)&&clean(s?.revision)&&clean(s?.locator)
const canonical=item=>JSON.stringify([item.id,item.caseId,item.ownerId,item.domain,item.subjectId,
 item.issue,item.observations,item.sources,item.proposedAction,item.reason,item.target])
export const COMPLIANCE_DOMAINS=[...domains]
export function newReviewMatter({id,caseId,ownerId,domain,subjectId,issue}={}){
 if(!clean(id)||!clean(caseId)||!clean(ownerId)||!domains.has(domain)||!clean(subjectId)||clean(issue).length<10)
  throw Error('A scoped issue, subject and supported domain are required')
 return {id:clean(id),caseId:clean(caseId),ownerId:clean(ownerId),domain,subjectId:clean(subjectId),
  issue:clean(issue),observations:[],sources:[],proposedAction:null,reason:'',target:null,
  status:'draft',review:null,approval:null,history:[{status:'draft',event:'created'}]}
}
export function updateReviewMatter(item,changes={}){
 if(item?.status!=='draft')throw Error('Reviewed matters cannot be modified: create another revision')
 const keys=['observations','sources','proposedAction','reason','target']
 if(Object.keys(changes).some(key=>!keys.includes(key)))throw Error('Protected matter fields cannot be modified')
 const copy={...item}
 if(changes.observations!==undefined){
  if(!Array.isArray(changes.observations))throw Error('Observations must be an array')
  copy.observations=changes.observations.map(x=>({kind:clean(x.kind),date:clean(x.date),
   value:clean(x.value),status:x.status,sourceId:clean(x.sourceId)}))
 }
 if(changes.sources!==undefined){
  if(!Array.isArray(changes.sources))throw Error('Sources must be an array')
  copy.sources=changes.sources.map(x=>({id:clean(x.id),revision:clean(x.revision),
   locator:clean(x.locator),reviewed:x.reviewed===true}))
 }
 if(changes.proposedAction!==undefined)copy.proposedAction=changes.proposedAction
 if(changes.reason!==undefined)copy.reason=clean(changes.reason)
 if(changes.target!==undefined)copy.target=changes.target?clean(changes.target):null
 return copy
}
export function reviewMatterIssues(item){
 const issues=[]
 if(!item?.observations?.length)issues.push('missing_observations')
 if(!item?.sources?.length||item.sources.some(s=>!validSource(s)))issues.push('missing_sources')
 const sources=new Map((item?.sources||[]).map(s=>[s.id,s]))
 for(const row of item?.observations||[]){
  if(!clean(row.kind)||!date(row.date)||clean(row.value).length<2||!states.has(row.status))
   issues.push('invalid_observation')
  if(row.status==='supported'&&(!clean(row.sourceId)||!sources.get(row.sourceId)?.reviewed))
   issues.push('unreviewed_assertion')
 }
 if(!actions.has(item?.proposedAction))issues.push('missing_action')
 if(clean(item?.reason).length<25)issues.push('missing_reason')
 if(item?.proposedAction==='prepare_response'&&!clean(item.target))issues.push('target_missing')
 if(item?.proposedAction==='no_change'&&(item.observations||[]).some(row=>row.status!=='supported'))issues.push('unresolved_no_change')
 if(['employment','payroll','social_insurance'].includes(item?.domain) ||
   (item?.domain==='customs'&&(item?.observations||[]).some(x=>['employment_status','actual_work','social_reporting'].includes(x.kind)))){
  const kinds=new Set((item.observations||[]).map(row=>row.kind))
  // For a work-start or payroll conclusion, distinct evidentiary streams are required.
  for(const key of ['employment_status','actual_work','time_records','payroll','payment','social_reporting'])
   if(!kinds.has(key))issues.push('missing_'+key)
 }
 return [...new Set(issues)]
}
export function generateAuthorityQuestions(item){
 const questions=[]
 if(!['employment','payroll','social_insurance','customs'].includes(item?.domain))return questions
 const byKind=new Map((item.observations||[]).map(x=>[x.kind,x]))
 const has=kind=>byKind.get(kind)?.status==='supported'
 const add=(code,prompt)=>questions.push({code,prompt,needsHumanReview:true})
 if(!has('employment_status'))add('employment_status','Arbeitsvertrag, vereinbarter Beginn, Beendigung und Wirksamkeit klären.')
 if(!has('actual_work'))add('actual_work','Hat die Person tatsächlich gearbeitet? Einsatzplan, Bestätigungen und Alternativnachweise prüfen.')
 if(!has('time_records'))add('time_records','Beginn, Ende und Dauer der dokumentierten täglichen Arbeit prüfen; fehlende Aufzeichnungen nicht durch Nullstunden ersetzen.')
 if(!has('payroll'))add('payroll','Entgeltansprüche und Abrechnung einschließlich möglicher Ansprüche ohne Arbeitsleistung fachlich prüfen.')
 if(!has('payment'))add('payment','Zahlungsnachweise und Zahlungsabweichungen abstimmen.')
 if(!has('social_reporting'))add('social_reporting','Sofortmeldung, reguläre Anmeldung, Abmeldung, etwaige Stornierung und Empfangsbestätigungen getrennt prüfen.')
 // A submitted immediate notification does not prove a day of work.
 if(byKind.get('social_reporting')?.value?.includes('Sofortmeldung')&&!has('actual_work'))
  add('notification_not_work','Eine Sofortmeldung beweist nicht, dass die Tätigkeit tatsächlich aufgenommen wurde.')
 return questions
}
export function reviewMatter(item,{reviewer,reviewedAt,note,currentSourceRevisions={}}={}){
 if(item?.status!=='draft')throw Error('Only drafts may be reviewed')
 const issues=reviewMatterIssues(item)
 if(issues.length)throw Error('Review blocked: '+issues.join(','))
 if(!clean(reviewer)||!date(reviewedAt)||clean(note).length<15)throw Error('Named reasoned review required')
 if(item.sources.some(s=>currentSourceRevisions[s.id]!==s.revision))throw Error('Stale source revision')
 const reviewed={...item,status:'reviewed'}
 return {...reviewed,review:{reviewer:clean(reviewer),reviewedAt,note:clean(note),fingerprint:canonical(reviewed)},
  history:[...item.history,{status:'reviewed',reviewer:clean(reviewer),date:reviewedAt}]}
}
export function approveMatter(item,{approver,approvedAt,reason,currentSourceRevisions={}}={}){
 if(item?.status!=='reviewed'||!item.review||item.review.fingerprint!==canonical(item)||
  reviewMatterIssues(item).length)throw Error('Reviewed unchanged matter required')
 if(item.sources.some(s=>currentSourceRevisions[s.id]!==s.revision))throw Error('Source changed')
 if(!clean(approver)||!date(approvedAt)||clean(reason).length<15)throw Error('Documented approval required')
 if(clean(approver).toLowerCase()===item.review.reviewer.toLowerCase())throw Error('Independent approver required')
 if(approvedAt<item.review.reviewedAt)throw Error('Approval predates review')
 const approved={...item,status:'approved_for_preparation'}
 return {...approved,approval:{approver:clean(approver),approvedAt,reason:clean(reason),fingerprint:canonical(approved)},
  history:[...item.history,{status:'approved_for_preparation',approver:clean(approver),date:approvedAt}]}
}
export function canPrepareExternalAction(item,currentSourceRevisions={}){
 return item?.status==='approved_for_preparation'&&item.approval?.fingerprint===canonical(item)&&
  item.review?.fingerprint===canonical(item)&&reviewMatterIssues(item).length===0&&
  item.sources.every(s=>currentSourceRevisions[s.id]===s.revision)
}
// Approval here never authorizes or invokes a live filing, notification or payroll posting.
// A separate recipient-specific send confirmation must be implemented and enforced.
export function prepareReviewedPacket(item,currentSourceRevisions={}){
 if(!canPrepareExternalAction(item,currentSourceRevisions))throw Error('Not approved or source changed')
 return {caseId:item.caseId,domain:item.domain,subjectId:item.subjectId,issue:item.issue,
  proposedAction:item.proposedAction,reason:item.reason,
  sources:item.sources.map(s=>({id:s.id,revision:s.revision,locator:s.locator})),
  observations:item.observations,approvedBy:item.approval.approver,deliveryStatus:'NOT_SENT'}
}
