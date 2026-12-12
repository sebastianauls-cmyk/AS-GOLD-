import assert from 'node:assert/strict';
import {privateContextHistory} from '../supabase/functions/_shared/privateContextHistory.mjs';
const record=(id,project,person,date,text,extra={})=>({id,owner_id:'test-owner',project_id:project,person_ids:[person],recorded_on:date,source_ref:'synthetic://'+project+'/'+id,text,...extra});
const rows=[
record('1','business','p1','2012-01-01','Historical business assistance'),
record('2','insolvency','p1','2022-07-07','Insolvency assistance'),
record('3','insurance','p1','2026-12-01','Recent insurance assistance'),
record('4','property','p2','2016-01-01','House and running costs'),
record('5','estate','p3','2026-12-01','Estate work and garden care'),
record('6','company','p4','2026-03-01','Company sale and later accounting'),
record('7','estate','p3','2026-12-02','Corrected estate note',{supersedes_id:'5'}),
record('8','insurance','p1','2026-12-02','Foreign owner',{owner_id:'other-owner'}),
record('9','excluded','p1','2026-12-02','Excluded project'),
record('10','business','p1','2027-01-01','Future record')
];
const options={ownerId:'test-owner',records:rows,allowedProjectIds:['business','insolvency','insurance','property','estate','company'],asOf:'2026-12-12'};
const all=privateContextHistory(options);
assert.equal(all.entries.length,7);
assert.equal(all.entries.find(x=>x.id==='5').superseded,true);
assert.equal(all.entries.find(x=>x.id==='7').superseded,false);
assert.deepEqual(privateContextHistory({...options,personIds:['p1']}).entries.map(x=>x.id),['1','2','3']);
assert.deepEqual(privateContextHistory({...options,records:[...rows].reverse()}),all);
assert.deepEqual(privateContextHistory({...options,records:[...rows,rows[0]]}),all);
assert.throws(()=>privateContextHistory({...options,records:[...rows,{...rows[0],text:'conflict'}]}),/Conflicting/);
assert.throws(()=>privateContextHistory({...options,records:[{...rows[0],source_ref:''}]}),/provenance/);
assert.equal(privateContextHistory({...options,allowedProjectIds:[]}).entries.length,0);
assert.equal(all.scope,'private_context_not_case_evidence');
assert.equal(all.coverage,'supplied_records_only');
assert.throws(()=>privateContextHistory({...options,ownerId:''}));
console.log('Private context history regression: historical recall, project boundaries, owner isolation, provenance, revisions, deduplication and deterministic ordering passed.');
