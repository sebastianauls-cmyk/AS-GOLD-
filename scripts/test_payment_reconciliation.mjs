import assert from 'node:assert/strict'
import {extractReconciliationEntries,reconcileInvoicePayments} from '../app/modules/cases/lib/paymentReconciliation.mjs'
const caseItem={id:'a',owner_id:'one'}
const invoice=(id,reference,value='1.200,00')=>({id,case_id:'a',owner_id:'one',title:'Rechnung '+id,updated_at:'2026-12-01',
 extracted_text:'Rechnungsnummer: '+reference+'\nGesamtbetrag: '+value+' EUR'})
const statement=(id,lines)=>({id,case_id:'a',owner_id:'one',title:'Kontoauszug',extracted_text:lines.join('\n')})
const booking=(value,reference)=>'Buchung: 04.12.2026 | '+value+' EUR | Verwendungszweck: '+reference
const docs=[invoice('i1','RG-2026-004'),statement('b1',[booking('-1.200,00','RG-2026-004')])]
const r=reconcileInvoicePayments({caseItem,documents:docs})
assert.equal(r.invoices.length,1)
assert.equal(r.payments.length,1)
assert.equal(r.summary.candidates,1)
assert.equal(r.findings[0].status,'candidate_review')
assert.equal(r.confirmedMatches,0)
assert.equal(r.findings[0].candidates[0].line,1)
assert.equal(r.findings[0].invoice.evidence.number,'Rechnungsnummer: RG-2026-004')
assert.equal(r.findings[0].requiresReview,true)
assert.equal(reconcileInvoicePayments({caseItem,documents:[...docs,{...docs[0],id:'foreign',owner_id:'two'}]}).invoices.length,1)
assert.equal(reconcileInvoicePayments({caseItem,documents:[...docs,{...docs[0],id:'foreign',case_id:'b'}]}).invoices.length,1)
const mismatch=reconcileInvoicePayments({caseItem,documents:[invoice('i1','RG-2026-004'),statement('b1',[booking('-900,00','RG-2026-004')])]})
assert.equal(mismatch.findings[0].status,'amount_mismatch')
const repeated=reconcileInvoicePayments({caseItem,documents:[invoice('i1','RG-2026-004'),invoice('i2','RG-2026-004'),docs[1]]})
assert.equal(repeated.findings[0].status,'duplicate_invoice_reference')
assert.equal(repeated.findings[1].status,'duplicate_invoice_reference')
const split=reconcileInvoicePayments({caseItem,documents:[docs[0],statement('b1',[booking('-400,00','RG-2026-004'),booking('-800,00','RG-2026-004')])]})
assert.equal(split.findings[0].status,'multiple_payments_review')
assert.equal(split.confirmedMatches,0)
const unrelated=reconcileInvoicePayments({caseItem,documents:[docs[0],statement('b1',[booking('-1.200,00','RG-2026-005')])]})
assert.equal(unrelated.findings[0].status,'no_reference_match')
assert.equal(unrelated.unassignedPayments.length,1)
const noInference=extractReconciliationEntries({caseItem,documents:[{
 id:'x',case_id:'a',owner_id:'one',title:'E-Mail',extracted_text:'Wahrscheinlich RG-2026-004 bezahlt: 1.200,00 EUR'
}]})
assert.equal(noInference.invoices.length,0)
assert.equal(noInference.payments.length,0)
const noPartial=extractReconciliationEntries({caseItem,documents:[invoice('i','RG-2026-004','1.200')]})
assert.equal(noPartial.invoices.length,0)

const csvStatement=statement('csv1',[
 '"Buchungstag";"Betrag";"Verwendungszweck";"Währung"',
 '"04.12.2026";"-1.200,00";"Lieferung, RG-2026-004";"EUR"',
 '"05.12.2026";"-90,00";"Nicht zugeordnet; Büromaterial";"EUR"'
])
const csvResult=reconcileInvoicePayments({caseItem,documents:[docs[0],csvStatement]})
assert.equal(csvResult.payments.length,2)
assert.equal(csvResult.findings[0].status,'candidate_review')
assert.equal(csvResult.unassignedPayments.length,1)
assert.equal(csvResult.payments[0].line,2)
const nonEuro=statement('csv2',['Buchungstag;Betrag;Verwendungszweck;Währung','04.12.2026;-1.200,00;RG-2026-004;USD'])
assert.equal(extractReconciliationEntries({caseItem,documents:[nonEuro]}).payments.length,0)
const unrelatedTable=statement('csv3',['Name;Wert;Text','Muster;1.200,00;RG-2026-004'])
assert.equal(extractReconciliationEntries({caseItem,documents:[unrelatedTable]}).payments.length,0)

import fs from 'node:fs'
const ui=fs.readFileSync(new URL('../app/modules/cases/CaseCompletionPanels.js',import.meta.url),'utf8')
assert.match(ui,/data-payment-reconciliation="review-only"/)
assert.match(ui,/<PaymentReconciliationPanel language=\{language\}/)
assert.match(ui,/reconcileInvoicePayments\(\{caseItem:item\|\|\{\},documents\}\)/)
console.log('Reconciliation candidate matching, isolation, ambiguity and no-automatic-confirmation passed.')
