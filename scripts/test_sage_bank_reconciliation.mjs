import assert from 'node:assert/strict'
import {matchSageBankExports} from '../app/modules/cases/lib/sageBankReconciliation.mjs'
const bank=(rows)=>[
'Index,Auftragskonto,Buchungstag,Valutadatum,Buchungstext,Verwendungszweck,Glaeubiger ID,Mandatsreferenz,Kundenreferenz (End-to-End),Sammlerreferenz,Lastschrift Ursprungsbetrag,Auslagenersatz Ruecklastschrift,Beguenstigter/Zahlungspflichtiger,Kontonummer/IBAN,BIC (SWIFT-Code),Betrag,Waehrung,Info,Kategorie',
...rows.map(([date,amount,reference])=>'0,TEST,'+date+' 00:00:00,'+date+' 00:00:00,BUCHUNG,"'+reference+'",,,,,,,Firma,,,,',amount+',EUR,Umsatz gebucht,')
].join('\n')
const journal=(rows)=>[
'Index,Buchungsjournal,Datum,TAN,Nummer,Konto,Personenkonto,Gegenkonto,Buchungstext,Dokumentdatum,Dokumentnummer,Währung,Soll,Haben',
...rows.map(([date,amount,tan],i)=>{
  const parts=date.split('-')
  const german=parts[2]+'.'+parts[1]+'.'+parts[0]
  return i+',FIN - Finanzen,'+german+','+tan+',0,1200 - Bank,,1509 - Verrechnung,Test,'+german+',SPK25-'+tan+',EUR,'+(amount>0?amount:0)+','+(amount<0?-amount:0)
 })
].join('\n')
const cases=matchSageBankExports({year:2025,bankCsv:bank([
 ['2025-01-17','1200.00','Rechnung X'],
 ['2025-01-17','1200.00','Rechnung Y'],
 ['2025-03-10','-500.50','Miete']
]),sageCsv:journal([
 ['2025-01-17',1200,101],
 ['2025-03-10',-500.5,102]
])})
assert.equal(cases.bankCount,3)
assert.equal(cases.sageCount,2)
assert.equal(cases.matchedCount,2)
assert.equal(cases.missingCount,1,'duplicate bank movements require separate Sage entry')
assert.equal(cases.unmatchedSageCount,0)
assert.equal(cases.unmatchedNetCents,120000)
assert.equal(cases.confirmedAccountingEntries,0)
assert.equal(cases.missingInSage[0].sourceLine,3)
assert.equal(cases.reviewRequired,true)
assert.equal(matchSageBankExports({year:2024,bankCsv:bank([['2025-01-17','1200','X']]),sageCsv:journal([])}).bankCount,0)
assert.throws(()=>matchSageBankExports({year:2023}),/Unsupported year/)
const mismatch=matchSageBankExports({year:2025,bankCsv:bank([['2025-04-04','-50','Abschluss']]),sageCsv:journal([['2025-04-04',-55,103]])})
assert.equal(mismatch.matchedCount,0)
assert.equal(mismatch.missingCount,1)
assert.equal(mismatch.unmatchedSageCount,1)
console.log('Sage bank reconciliation: duplicates, date/amount matching, ambiguity and non-posting passed.')
