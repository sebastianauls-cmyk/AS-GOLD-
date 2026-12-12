import assert from 'node:assert/strict'
import fs from 'node:fs'
const page=fs.readFileSync(new URL('../app/werkzeuge/sage-bank/page.js',import.meta.url),'utf8')
assert.match(page, /'use client'/)
assert.match(page,/matchSageBankExports/)
assert.match(page,/\.text\(\)/)
assert.match(page,/result\?\.missingInSage/)
assert.match(page,/sourceLine/)
assert.match(page,/reviewRequired|Originale müssen vor einer Freigabe geprüft/)
assert.doesNotMatch(page,/\bfetch\s*\(|\bXMLHttpRequest\b|\bsupabase\b|\bcreateAssessmentRecord\b/)
assert.doesNotMatch(page,/onChange=.+upload|onSubmit=.+upload/)
console.log('Local Sage bank reviewer: no network or data writes; source lines and review disclaimer visible.')
