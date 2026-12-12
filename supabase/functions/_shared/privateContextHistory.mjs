// Private cross-project context is opt-in, separate from case evidence.
// Callers must supply records obtained through an authenticated owner-scoped query.
export function privateContextHistory({ownerId,records,allowedProjectIds,personIds=[],asOf}){
  if(typeof ownerId!=='string'||!ownerId||!Array.isArray(records)||!Array.isArray(allowedProjectIds)||!Array.isArray(personIds))throw new TypeError('Explicit owner and scope required');
  if(typeof asOf!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||!Number.isFinite(Date.parse(asOf)))throw new TypeError('Explicit review date required');
  const projects=new Set(allowedProjectIds),people=new Set(personIds),history=new Map();
  for(const entry of records){
    if(!entry||entry.owner_id!==ownerId||!projects.has(entry.project_id))continue;
    if(!Array.isArray(entry.person_ids)||!entry.person_ids.every(x=>typeof x==='string'))throw new TypeError('Invalid person links');
    if(people.size&&!entry.person_ids.some(id=>people.has(id)))continue;
    if(!entry.id||!entry.source_ref||typeof entry.text!=='string'||!entry.text.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(entry.recorded_on)||!Number.isFinite(Date.parse(entry.recorded_on)))throw new TypeError('Missing provenance');
    if(entry.recorded_on>asOf)continue;
    const item={id:entry.id,project_id:entry.project_id,person_ids:[...new Set(entry.person_ids)].sort(),source_ref:entry.source_ref,recorded_on:entry.recorded_on,event_date:entry.event_date??null,text:entry.text,kind:['original_reference','user_statement','interpretation'].includes(entry.kind)?entry.kind:'user_statement',supersedes_id:entry.supersedes_id??null};
    const key=JSON.stringify([item.project_id,item.id]);
    if(history.has(key)&&JSON.stringify(history.get(key))!==JSON.stringify(item))throw new Error('Conflicting revision identity');
    history.set(key,item);
  }
  const entries=[...history.values()].sort((a,b)=>a.recorded_on.localeCompare(b.recorded_on)||a.project_id.localeCompare(b.project_id)||a.id.localeCompare(b.id));
  const superseded=new Set(entries.filter(x=>x.supersedes_id).map(x=>JSON.stringify([x.project_id,x.supersedes_id])));
  return {as_of:asOf,scope:'private_context_not_case_evidence',coverage:'supplied_records_only',entries:entries.map(x=>({...x,superseded:superseded.has(JSON.stringify([x.project_id,x.id]))})),project_ids:[...projects].sort(),person_ids:[...people].sort()};
}
