# To fiktive salgsoppgaver for PAA

- [Fjordgløttvegen 14](fjordglottvegen-14.pdf) er en konsentrert salgsoppgave for en eierseksjon. Den har kjøps- og driftsøkonomi, gjengitt leieavtale, vedtektsopplysninger og en seks siders integrert tilstandsrapport. PAA bruker den versjonerte PDF-en med manuelt gjennomgått rapportområde i den lokale kontrollprøven.
- [Rognlysvingen 24B](rognlysvingen-24b.pdf) er en 100-siders salgsoppgave for et borettslag. Den har en 42-siders integrert tilstandsrapport, regnskapsvedlegg og KI-genererte fotoillustrasjoner. To fotoillustrasjoner på fysiske sider 99–100 er gjengitt i lav oppløsning. PAA viser ufullstendig dekning selv om alle graderte rapportfunn er med. Regnskapshistorikken gjelder hele det fiktive borettslaget.

Filer, befaringer, registreringer og leieavtaler er laget for kursdemoen. [Sensoroppskriften](../../README.md#sensorprøve-med-to-salgsoppgaver) bruker de ferdige PDF-ene direkte. [Fasiten](fasit.md) oppgir formler, beløp, fysiske PDF-sider og forventede anbefalinger.

PDF-ene er versjonerte leveransefiler. Ved vedlikehold kan de bygges med Python 3, ReportLab 4.4.4 og Pillow 13.0.0. Kjør `python3 examples/salgsoppgave/generer.py` og `python3 examples/salgsoppgave/generer-fjordglott.py` fra reporoten. Hvis Fjordgløttvegens bytes endres, gjennomgå rapportens dekning og kilder på nytt før SHA-256 i den [syntetiske offline-adapteren](../../src/backend/import/offline-adapter.ts) oppdateres. Innhold med annen hash går gjennom ordinær lokal import.
