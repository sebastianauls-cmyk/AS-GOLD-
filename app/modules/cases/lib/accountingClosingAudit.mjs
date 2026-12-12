// Read-only period closing checks. All monetary values are integer euro cents.
// Accounting meaning and ownership cannot be inferred from a bank reference.
const integer=value=>Number.isSafeInteger(value)
export function auditClosingPeriod({bankOpeningCents,bankReceiptsCents,bankPaymentsCents,bankClosingCents,sageBankCents,
  unpostedBankMovements=0,unpostedNetCents=0,accounts={},cashOpeningCents=null,cashClosingCents=null,
  cashMovementsVerified=false,stockCountVerified=false,allocations=[]}={}){
  const values=[bankOpeningCents,bankReceiptsCents,bankPaymentsCents,bankClosingCents,sageBankCents,unpostedNetCents]
  if(!values.every(integer)||![unpostedBankMovements].every(integer)||unpostedBankMovements<0)throw Error('Amounts must be integer cents and transaction count must be nonnegative')
  const calculatedBankCents=bankOpeningCents+bankReceiptsCents-bankPaymentsCents
  const differenceCents=bankClosingCents-sageBankCents
  const checks=[
    {key:'bank_continuity',pass:calculatedBankCents===bankClosingCents,observedCents:calculatedBankCents,expectedCents:bankClosingCents},
    {key:'bank_ledger_difference',pass:differenceCents===unpostedNetCents,observedCents:differenceCents,expectedCents:unpostedNetCents},
    {key:'journal_completeness',pass:unpostedBankMovements===0,count:unpostedBankMovements},
    {key:'cash_evidence',pass:cashMovementsVerified===true && integer(cashOpeningCents) && integer(cashClosingCents)},
    {key:'inventory_evidence',pass:stockCountVerified===true}
  ]
  const accountChecks=Object.entries(accounts).map(([number,data])=>{
    const verified=Boolean(data?.sourceVerified)
    const netCents=integer(data?.debitCents)&&integer(data?.creditCents)?data.debitCents-data.creditCents:null
    return {account:number,postedNetCents:netCents,postedVerified:verified,
      economicOwnerVerified:Boolean(data?.economicOwnerVerified),classificationPending:!verified||!data?.economicOwnerVerified}
  })
  const unverifiedAllocations=allocations.filter(x=>!x?.sourceVerified||!x?.ownerVerified||
    !integer(x?.amountCents)||!x?.purposeVerified)
  return {
    checks,accountChecks,unverifiedAllocations,
    calculatedBankCents,differenceCents,unpostedNetCents,
    closingReady:checks.every(x=>x.pass)&&accountChecks.every(x=>!x.classificationPending)&&unverifiedAllocations.length===0,
    finalAccountsPosted:false,
    humanApprovalRequired:true
  }
}
