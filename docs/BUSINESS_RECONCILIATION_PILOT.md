# AS Gold – Pilot: kaufmännischer Beleg- und Zahlungsabgleich

Status: Entwicklungsfunktion, **keine Freigabe zur produktiven Buchhaltung**.

## Nutzen
Die bestehende Fallakte zeigt Kandidaten für Zuordnungen zwischen Rechnungen und Bankbuchungen. Anstelle einer automatischen Verbuchung erhält der Nutzer eine Liste konkreter Prüfpunkte mit Originalbelegen.

## Erkannte Daten (Pilot)
1. Ausgelesene Rechnungsdokumente mit ausdrücklicher **Rechnungsnummer** und **Gesamtbetrag/Rechnungsbetrag** in EUR (deutsches Dezimalformat).
2. Eindeutig formatierte Buchungszeilen: `Buchung: 04.12.2026 | -1.200,00 EUR | Verwendungszweck: RG-2026-004`
3. Kontoauszugs-CSV mit Semikolon-Trennung und beschrifteten Spalten `Buchungstag;Betrag;Verwendungszweck;Währung` (EUR); korrekt maskierte Anführungszeichen werden unterstützt.

**Nicht erkannt:** generische oder unlesbare OCR-Belege, Bankformate ohne identifizierbare Spalten, unterschiedliche Währungen, Scanbilder ohne extrahierten Text, durchlaufende Tabellen ohne klare Buchungsfelder. Solche Belege bleiben offen.

## Sicherheitsgrenzen
- Keine automatische Statusänderung auf "bezahlt", keine Buchungen, kein Rechnungsversand, kein Schreiben an Dritte.
- Gleicher Betrag **allein** ist kein Zuordnungsgrund; die exakte Rechnungsreferenz muss in der Buchung enthalten sein.
- Doppelte Rechnungsnummer, Teilzahlungen, Mehrfachbuchungen und Betragabweichungen bleiben manuell zu prüfen.
- Rechnungs- und Kontoauszugsdaten werden auf die bestehende Fall- und Eigentümerzuordnung begrenzt.
- Quellen und Dokumentversionen bleiben offenlegbar; keine versteckte KI-Bewertung.
- Bestehende Tarife, Live-Zahlungssperre und White-Label-Kontaktgrenze bleiben unverändert.

## Pilot-Abnahme
- Synthetischer Musterkunde mit eindeutigem Rechnungsbeleg und Bank-CSV.
- Zweiter Musterkunde als Mandantentrennungs-Gegenprobe.
- Fehlende, doppelte, veränderte, teilweise und mehrfach gezahlte Rechnung testen.
- Summen und Zuordnung im Original prüfen; False Positives dokumentieren.
- `npm run test:business-continuity` und `npm run test:payment-reconciliation`
- Vollständige bestehende Release-Gates und Browser-/Staging-Abnahme.
- Keine produktive Freischaltung ohne explizite Freigabe.

## Was als Nächstes separat entwickelt werden muss
Standardisierte Importadapter für verschiedene Banken, explizite Zustimmung zu Datenimporten, gesicherte Review-Entscheidungen mit Auditlog, Abgleich über mehrere Rechnungen und Teilzahlungen, White-Label-Partner-/Mandantenverwaltung und KPI-Messung der tatsächlich eingesparten Bearbeitungszeit.
