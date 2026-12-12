// German public-authority evidence checklist as of 2026-12-12.
// Operational questions, not a binding legal determination. Applicability,
// retention and exemptions require fact-specific professional examination.
export const germanAuthorityRules = Object.freeze([
 {id:'sofortmeldung',domain:'social_insurance',label:'Sofortmeldung und Empfangsbestätigung',
  source:'https://www.gesetze-im-internet.de/sgb_4/__28a.html',
  applicability:'Listed sectors under § 28a Abs. 4 SGB IV including hospitality and fairground businesses',
  evidence:['Betriebsnummer und Arbeitgeber','Meldegrund 20','übermittelter Beginn','Eingangs-/Stornobeleg'],
  review:'Gemeldeter Beginn ist nicht automatisch Nachweis tatsächlicher Arbeit.'},
 {id:'employment_nonstart',domain:'social_insurance',label:'Tatsächliche Nichtaufnahme der Beschäftigung',
  source:'https://www.dsrv.info/de/Inhalt/20_Unsere_Verfahren/01_nationaler_Datenaustausch/03_Arbeitgeber/05_Sofortmeldungen/sofortmeldung_startseite',
  applicability:'Immediate notice issued but work may never have begun',
  evidence:['Vertrag und vereinbarter Beginn','Einsatzplan und nachvollziehbare Gegenbelege','Sofortmeldung','gegebenenfalls Stornobestätigung'],
  review:'Wurde Beschäftigung tatsächlich nicht aufgenommen, nennt DSRV eine Stornierungspflicht. Nicht mit einer Beschäftigung nach Arbeitsbeginn verwechseln.'},
 {id:'working_time',domain:'customs',label:'Tatsächliche Arbeitszeiten und Dokumentation',
  source:'https://www.gesetze-im-internet.de/milog/__17.html',
  applicability:'Covered jobs and sectors, subject to statutory exceptions and simplifications',
  evidence:['Tagesbezogener Beginn','Tagesbezogenes Ende','Tagesbezogene Dauer','Zeitpunkt der Erstellung','Originalversion und Korrekturhistorie'],
  review:'§17 MiLoG: spätestens sieben Kalendertage nach Arbeitstag aufzeichnen; mindestens zwei Jahre ab maßgeblichem Aufzeichnungszeitpunkt aufbewahren. Anwendbarkeit prüfen.'},
 {id:'payroll',domain:'payroll',label:'Entgeltunterlagen und Sozialversicherungsnachweise',
  source:'https://www.gesetze-im-internet.de/beitrvv/__8.html',
  applicability:'Employees and their corresponding remuneration records',
  evidence:['Beginn und Ende','Beschäftigungsart','Entgelt je Zeitraum','Beitragsgruppen/Einzugsstelle','Lohnabrechnung','Meldedaten und Stornos'],
  review:'Melde-, Entgelt- und tatsächliche Arbeitszeiten getrennt prüfen; gegebenenfalls Entgeltansprüche ohne Arbeitsleistung fachlich beurteilen.'},
 {id:'wage_without_work',domain:'employment',label:'Entgeltanspruch trotz fehlender Einsatzstunden',
  source:'https://www.gesetze-im-internet.de/bgb/__615.html',
  applicability:'Existing employment and potential employer default in accepting the agreed work',
  evidence:['vereinbarte Arbeitszeit und Vergütung','Arbeitsangebot oder Einsatzabsage','Kommunikation und Arbeitsbereitschaft','Kündigungs-/Beendigungsnachweis'],
  review:'Auch ohne tatsächlich geleistete Arbeit kann ein Vergütungsanspruch bestehen. Arbeitsvertrag, Annahmeverzug und sonstige Umstände fachlich prüfen.'},
 {id:'regular_reporting',domain:'social_insurance',label:'Reguläre An- und Abmeldungen',
  source:'https://www.gesetze-im-internet.de/de_v/__6.html',
  applicability:'Social-insurance-reportable employment; relevant deadlines and reporting categories',
  evidence:['Reguläre Anmeldung mit Meldegrund','Abmeldung mit Meldegrund','Übermittlungs- und Stornobestätigung','Beschäftigungsbeginn und -ende'],
  review:'Sofortmeldung ersetzt reguläre An- und Abmeldungen nicht; insbesondere § 6–8 DEÜV prüfen.'},
 {id:'customs_request',domain:'customs',label:'Prüfungsanfrage des Zolls',
  source:'https://www.gesetze-im-internet.de/schwarzarbg_2004/__5.html',
  applicability:'Only actual and relevant requests within the authority’s powers',
  evidence:['Originalanfrage mit Aktenzeichen','angeforderte Unterlagen','Person und Beschäftigungszeitraum','Rückfrage und Antwortentwurf','interne Freigabe und Versandnachweis'],
  review:'§5 SchwarzArbG: relevante Unterlagen und Auskünfte bereitstellen; besondere Auskunftsverweigerungsrechte und elektronische Datenanforderungen fachlich prüfen. Keine automatische Übermittlung.'}
])
export function evidenceChecklistFor(domain){
 return germanAuthorityRules.filter(rule=>rule.domain===domain)
}
