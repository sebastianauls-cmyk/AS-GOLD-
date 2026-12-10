import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {quoteWorkspaceCsvCell as quote} from '../app/modules/services/workspaceCsv.mjs'
for(const value of ['=1+1','+1','-1','@SUM(1)','  =1','\t=1','\r=1','\n=1','＝1','＋1','－1','＠1','\uFEFF=1']){
  assert.equal(quote(value),'"\t'+value+'"')
}
for(const [input,expected] of [['Rechnung','"Rechnung"'],['1.234,56 EUR','"1.234,56 EUR"'],['normal; "Text"','"normal; ""Text"""'],['Zeile 1\nZeile 2','"Zeile 1\nZeile 2"'],['','""'],[null,'""'],['=1";=2','"\t=1"";=2"']])assert.equal(quote(input),expected)
const service=await readFile(new URL('../app/modules/services/exportService.js',import.meta.url),'utf8')
assert.ok(service.includes('row.map(quoteWorkspaceCsvCell)'))
console.log('CSV: 20 formula-prefix, quoting and ordinary-text cases passed; workspace serializer uses the tested helper.')
