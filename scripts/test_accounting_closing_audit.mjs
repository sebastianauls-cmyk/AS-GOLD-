import assert from 'node:assert/strict'
import {auditClosingPeriod} from '../app/modules/cases/lib/accountingClosingAudit.mjs'
const p=auditClosingPeriod({
 bankOpeningCents:7866,bankReceiptsCents:6540442,bankPaymentsCents:6345836,
 bankClosingCents:202472,sageBankCents:3158903,
 unpostedBankMovements:113,unpostedNetCents:-2956431,
 accounts:{'1509':{debitCents:2194995,creditCents:4891361,sourceVerified:true,economicOwnerVerified:false}},
 cashOpeningCents:150000,cashClosingCents:100000,
 cashMovementsVerified:false,stockCountVerified:false,
 allocations:[{amountCents:4890000,sourceVerified:true,ownerVerified:false,purposeVerified:false}]
})
assert.equal(p.calculatedBankCents,202472)
assert.equal(p.differenceCents,-2956431)
assert.ok(p.checks.find(c=>c.key==='bank_continuity').pass)
assert.ok(p.checks.find(c=>c.key==='bank_ledger_difference').pass)
assert.equal(p.checks.find(c=>c.key==='journal_completeness').pass,false)
assert.equal(p.accountChecks[0].postedNetCents,-2696366)
assert.equal(p.accountChecks[0].classificationPending,true)
assert.equal(p.unverifiedAllocations.length,1)
assert.equal(p.closingReady,false)
const complete=auditClosingPeriod({
 bankOpeningCents:0,bankReceiptsCents:10000,bankPaymentsCents:9000,
 bankClosingCents:1000,sageBankCents:1000,unpostedBankMovements:0,unpostedNetCents:0,
 cashOpeningCents:0,cashClosingCents:0,cashMovementsVerified:true,stockCountVerified:true,
 accounts:{'1200':{debitCents:1000,creditCents:0,sourceVerified:true,economicOwnerVerified:true}}
})
assert.equal(complete.closingReady,true)
assert.equal(complete.finalAccountsPosted,false)
assert.throws(()=>auditClosingPeriod({bankOpeningCents:1.55}),/integer cents/)
console.log('Accounting close: bank rollforward, posting gap, owner verification and inventory guards passed.')
