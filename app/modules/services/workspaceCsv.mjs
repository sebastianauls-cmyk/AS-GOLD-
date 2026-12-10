// Case exports are human-readable text, not executable spreadsheet formulas.
// A tab inside a quoted field is the Excel-oriented mitigation for formula prefixes.
// Other spreadsheet applications and save/reopen behavior must be verified separately.
export function quoteWorkspaceCsvCell(value){
  const text=String(value??'')
  const risky=/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(text)||/^[\t\r\n]/u.test(text)
  const safe=risky?'\t'+text:text
  return '"'+safe.replace(/"/g,'""')+'"'
}
