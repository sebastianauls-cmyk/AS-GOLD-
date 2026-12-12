// Read-only correction review state machine.
// A bank-to-Sage candidate is never proof of a posting or account allocation.
// This module cannot call Sage. Approvals authorize a reviewed EXPORT only.
const clean=x=>String(x??'').trim()
const validCents=x=>Number.isSafeInteger(x)&&x>=0
const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(clean(x))
const validAccount=x=>/^\d{3,8}$/.test(clean(x))
const boundText=(x,max)=>clean(x).slice(0,max)
const validRef=x=>clean(x).length>=6&&clean(x).length<=300
const equality=(a,b)=>a===b
const fingerprint=x=>JSON.stringify([
  x.caseId,x.ownerId,x.bankLine,x.sourceDocumentId,x.sourceRevision,
  x.bankDate,x.bankCents,x.sollAccount,x.habenAccount,x.amountCents,
  x.reason,x.evidenceReference,x.economicOwner,x.vatTreatment
])
export function createCorrectionDraft({caseId,ownerId,bankLine,sourceDocumentId,sourceRevision,bankDate,bankCents}={}){
  if(!clean(caseId)||!clean(ownerId)||!Number.isSafeInteger(bankLine)||bankLine<2||
    !clean(sourceDocumentId)||!clean(sourceRevision)||!validDate(bankDate)||
    !Number.isSafeInteger(bankCents)||bankCents===0)throw Error('Missing valid original source and bank movement')
  return {
    caseId:clean(caseId),ownerId:clean(ownerId),bankLine,
    sourceDocumentId:clean(sourceDocumentId),sourceRevision:clean(sourceRevision),
    bankDate:clean(bankDate),bankCents,
    sollAccount:'',habenAccount:'',amountCents:Math.abs(bankCents),
    reason:'',evidenceReference:'',economicOwner:'',vatTreatment:'unresolved',
    status:'draft',review:null,approval:null
  }
}
function mustBeDraft(x){if(x?.status!=='draft')throw Error('Correction cannot be edited after review')}
export function editCorrectionDraft(draft,changes={}){
  mustBeDraft(draft)
  const allowed=['sollAccount','habenAccount','amountCents','reason','evidenceReference','economicOwner','vatTreatment']
  if(Object.keys(changes).some(key=>!allowed.includes(key)))throw Error('Attempt to change protected source fields')
  return {...draft,...changes,review:null,approval:null}
}
export function correctionIssues(x){
  const issues=[]
  if(!validAccount(x?.sollAccount)||!validAccount(x?.habenAccount)||x?.sollAccount===x?.habenAccount)issues.push('accounts')
  if(!validCents(x?.amountCents)||x.amountCents===0||x.amountCents!==Math.abs(x.bankCents))issues.push('amount')
  if(clean(x?.reason).length<20)issues.push('reason')
  if(!validRef(x?.evidenceReference))issues.push('evidence')
  if(clean(x?.economicOwner).length<3)issues.push('ownership')
  if(!['no_vat','with_vat_reviewed','not_applicable'].includes(x?.vatTreatment))issues.push('vat')
  if(!clean(x?.sourceRevision)||!clean(x?.sourceDocumentId))issues.push('source')
  return issues
}
export function submitCorrectionForReview(draft,{reviewer,reviewedAt,sourceRevision,reviewNote}={}){
  mustBeDraft(draft)
  const issues=correctionIssues(draft)
  if(issues.length)throw Error('Incomplete correction: '+issues.join(','))
  if(!clean(reviewer)||!validDate(reviewedAt)||!clean(reviewNote)||clean(reviewNote).length<12)
    throw Error('A named reviewer, review date and documented review note are required')
  if(!equality(clean(sourceRevision),draft.sourceRevision))throw Error('Source changed; review is stale')
  const core={...draft,status:'reviewed'}
  return {...core,review:{
    reviewer:clean(reviewer),reviewedAt,reviewNote:boundText(reviewNote,500),
    fingerprint:fingerprint(core),sourceRevision:core.sourceRevision
  },approval:null}
}
export function approveCorrection(reviewed,{approver,approvedAt,approvalReason,sourceRevision}={}){
  if(reviewed?.status!=='reviewed'||!reviewed.review)throw Error('Correction must be reviewed first')
  if(correctionIssues(reviewed).length||reviewed.review.fingerprint!==fingerprint(reviewed)||
    reviewed.sourceRevision!==clean(sourceRevision))throw Error('Review invalid or source changed')
  if(!clean(approver)||!validDate(approvedAt)||clean(approvalReason).length<12)
    throw Error('Named approval, date and written justification are required')
  // Four-eyes control: reviewer must not approve own work.
  if(clean(approver).toLocaleLowerCase('de-DE')===reviewed.review.reviewer.toLocaleLowerCase('de-DE'))
    throw Error('Reviewer cannot be approver')
  if(approvedAt<reviewed.review.reviewedAt)throw Error('Approval cannot predate review')
  const core={...reviewed,status:'approved_for_export'}
  return {...core,approval:{approver:clean(approver),approvedAt,
    approvalReason:boundText(approvalReason,500),fingerprint:fingerprint(core)}}
}
export function rejectCorrection(item,{actor,note,date}={}){
  if(!['draft','reviewed','approved_for_export'].includes(item?.status))throw Error('Invalid state')
  if(!clean(actor)||clean(note).length<12||!validDate(date))throw Error('Rejection requires a reason')
  return {...item,status:'rejected',approval:null,rejection:{actor:clean(actor),note:boundText(note,500),date}}
}
export function canExportCorrection(item,{sourceRevision}={}){
  return item?.status==='approved_for_export'&&item.approval?.fingerprint===fingerprint(item)&&
    item.review?.fingerprint===fingerprint(item)&&
    item.sourceRevision===clean(sourceRevision)&&correctionIssues(item).length===0
}
export function approvedCorrectionExport(items=[],sourceRevisions={}){
  // Must fail as a whole; never silently drop unapproved corrections.
  if(!items.length||new Set(items.map(x=>x.ownerId)).size!==1||new Set(items.map(x=>x.caseId)).size!==1||
    items.some(x=>!canExportCorrection(x,{sourceRevision:sourceRevisions[x.sourceDocumentId]})))
    throw Error('Unapproved, changed or incomplete correction – export blocked')
  // CSV is review-only, not a Sage-import or journal posting interface.
  const safe=x=>'"'+clean(x).replace(/^[=+\-@\t\r]/,'\u0027$&').replace(/"/g,'""')+'"'
  return [
    ['Case','Bank line','Date','Soll','Haben','EUR cents','Reason','Evidence','Economic owner','VAT','Reviewer','Approver','Status'].map(safe).join(';'),
    ...items.map(x=>[x.caseId,x.bankLine,x.bankDate,x.sollAccount,x.habenAccount,x.amountCents,
      x.reason,x.evidenceReference,x.economicOwner,x.vatTreatment,x.review.reviewer,x.approval.approver,
      'Approved for review export only'].map(safe).join(';'))
  ].join('\r\n')
}
