import assert from 'node:assert/strict'
import fs from 'node:fs'
import {germanAuthorityRules,evidenceChecklistFor} from '../app/modules/cases/lib/germanAuthorityEvidenceRules.mjs'
const ids=new Set(germanAuthorityRules.map(x=>x.id))
for(const expected of ['sofortmeldung','employment_nonstart','working_time','payroll','regular_reporting','customs_request','wage_without_work'])assert.ok(ids.has(expected))
for(const rule of germanAuthorityRules){
 assert.match(rule.source,/^https:\/\//)
 assert.ok(rule.evidence.length>0)
}
assert.ok(evidenceChecklistFor('customs').length>=2)
const page=fs.readFileSync(new URL('../app/werkzeuge/pruefakte/page.js',import.meta.url),'utf8')
assert.match(page,/germanAuthorityRules/)
assert.match(page,/Finanzkontrolle Schwarzarbeit/)
assert.match(page,/Keine Stundenaufzeichnung/)
assert.match(page,/keine Übermittlung/)
assert.doesNotMatch(page,/supabase|fetch\(|sendEmail|sendMessage|createClient/)
console.log('Authority review: law source checklist, nonstart employment workflow and no external transmission passed.')
