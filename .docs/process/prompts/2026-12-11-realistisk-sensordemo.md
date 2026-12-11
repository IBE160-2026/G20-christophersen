# Realistisk fiktiv salgsoppgave, 11. desember 2026

Brukeren ba om én mer realistisk fiktiv salgsoppgave som hoveddemo for sensor, rundt 100 sider, med fasit, leiereferanse, mye individuell taksttekst og gjerne noen uklare bilder. Filen skulle prøves i PAA før eventuell push.

Dokumentet og dets eiendomsdata er fiktive. Tekst og målepunkter ble skrevet for dokumentet, og fotoillustrasjonene er KI-genererte. De publiserte leiereferansene kommer fra PAA sitt eksisterende lokale datasett. Grader, kildeplasseringer og økonomifasit ble fastsatt før importprøven. Nettleserprøven bruker den vanligste PDF-inngangen i demomodus og verifiserer kildefunn, lokal leiereferanse, avstemt fellesgjeld og respons på renteendring. Produksjonskoden er uendret.

## Oppfølging etter brukerprøven

Brukeren opplevde at fotomotivene så ut til å komme fra ulike leiligheter, og at boligfoto, månedlig kontantstrøm, kjente årlige kostnader og avkastning etter drift manglet i PAA.

Bildeserien ble laget med det innebygde bildegenereringsverktøyet. Bestillingen var en sammenhengende visning av én enkel 70 m² borettslagsleilighet i en eldre teglblokk i Oslo. Stue og kjøkken skulle ha samme parkett, spisebord og lys fra treet utenfor. Balkongen skulle ha samme teglvegg og rekkverk som fasaden. Badet skulle ha små mørke gulvfliser, beige veggfliser og en glasskjerm. Nærbildet av dusjsonen er et utsnitt av det samme badet. Bildearket ligger i `examples/salgsoppgave/illustrasjoner.jpg`.

Satt boligfakta over bildet på PDF-forsiden slik at den eksisterende bildekontrollen kan identifisere det. Den lokale økonomitolkningen bruker en eksplisitt kilde for inkluderingen av felleslånsbetalingen, sammen med avstemte beløp for samme periode og år. Ingen match på filnavn, adresse eller dokumenthash. Manglende eller motstridende grunnlag gir fortsatt ukjent delsum. Øvrig drift må fortsatt vurderes.

En ny nettleserprøve åpnet PDF-en i ordinær demomodus med tom API-nøkkel. Den verifiserte forsidefoto, 48 000 kr i årlig driftsdelsum, 4,53 % foreløpig avkastning etter drift, −3 879 kr per måned i standardscenarioet, videre endring med finansieringen og uendret kildebelegg for rapportfunnene. Ingen eksterne nettleserkall. SHA-256 for den oppdaterte PDF-en er `e7bfb84a158ef25efdba25c9db0689004c3c120b1d8d0ba13bc6159fc9c3a13a`.
