# Regresjonsgjennomgang for innlevering 15. desember 2026

Kontrollen følger sensorens oppskrift for ren oppstart, kjerneflyt, uventet input, tastatur og testkjøring. Kravene er fra den gjeldende PRD-en. Den eldre firetrinnsflyten er fortsatt tilgjengelig fra **Bak tallene** før PDF-import. Etter opplasting bruker sensor normalt den samlede kontrollsiden. Begge bruker samme økonomivalidering, kostnadsfelt og kontrollerte resultat. [Sensorveiledning, s. 2–6](../../reference/course/Sensorveiledning-IBE160-Del-1.pdf) · [Gjeldende PRD](../../planning-artifacts/prds/prd-IBE160-2026-10-10/prd.md) · [Faglærerens tilbakemelding og oppfølging](../../planning-artifacts/prds/prd-IBE160-2026-10-10/oppfolging-prd-2026-11-19.md) · [Aktiv promptlogg](../prompts/session-01a276de-ed42-7ff2-9360-f897ea70f0a1.jsonl)

## De 13 opprinnelige feilene

Feilene ble først observert på `bb3c08a`. Historikken viser at `8df6b56` innførte kopiering fra investeringsoversikten, la kostnadsinnholdet bak en åpne/lukke-kontroll og endret resultatoverskriften. `edb0e71` samlet PDF-kontrollen på én side. Ved ny kjøring ble faktiske brukerhandlinger lagt inn før de opprinnelige faglige kontrollene. Tidsavbruddene i de opprinnelige testene ventet på skjulte knapper. Feilene i tabellen skyldtes testforventninger eller PAA.

| Nr. | Opprinnelig prøve | Klassifisering og observasjon | Krav og relevans for sensor |
| --- | --- | --- | --- |
| 1 | 1.3, 1440×900 | Utdatert test. Den forventet 29 gamle kontroller, utelot kopieringsknappen og tok med et skjult kostnadsfelt. PDF-velgeren ligger bak en egen kontroll. | FR-1, FR-4, NFR-2. Tastaturrekkefølge ved registrering. Kopieringsknappen brukes også i README. |
| 2 | 1.3, 720×450 | Samme utdaterte forventning. Tastaturrekkefølge, etiketter og fokus måles med dagens kontroller. | NFR-2. Relevant ved mindre vindu eller zoom. |
| 3 | 1.3, 360×225 | Samme utdaterte forventning. Etiketter og fokusring fungerer i det smale vinduet. | NFR-2. Prøver responsiv tilgjengelighet. |
| 4 | 1.3, 360×160 | Utdatert forventning først. Tastaturprøven avdekket deretter klipping av fokusringen på kostnadsoverskriften. Rettet CSS på korte flater. | NFR-2. Grensetilfelle for tastatur. |
| 5 | 1.3, 320×160 | Samme utdaterte forventning og samme klipping som nr. 4. | NFR-2. Grensetilfelle for tastatur. |
| 6 | 1.5, fordeling 120 000 = 100 000 + 20 000 | Utdatert test. Det opprinnelige klikket fant ingen synlig knapp før kostnadspanelet ble åpnet. Fordeling, inkludering, fjernet overpost og uendrede D/J-totaler består. | FR-2. Sensor kan kontrollere at fellesgjeldbetaling inngår én gang. |
| 7 | 1.5, åpen konflikt og kostnad, 1440×900 | Utdatert åpning av skjemaet skjulte en produktfeil. Da siste kostnadspost ble fjernet, lukket panelet seg før **Legg til kostnadsinnhold** kunne få fokus. | NFR-2 og FR-4. Gjelder tastaturretting før tallbekreftelse. |
| 8 | 1.5, åpen konflikt og kostnad, 360×225 | Samme skjulte knapp og produktfeil ved sletting som nr. 7. | NFR-2, FR-4. Samme retting i smal visning. |
| 9 | 1.5, åpen konflikt og kostnad, 320×160 | Samme skjulte knapp og slettingsfeil som nr. 7. Fokusringen ved kostnadsoverskriften ble også klippet som i nr. 5. | NFR-2, FR-4. Prøver begge fokusrettingene ved liten plass. |
| 10 | 1.5, like lange navn, 1440×900 | Utdatert test. Med panelet åpnet er begge feil knyttet til feltene, og skjemaet holder vinduets bredde. | FR-3, NFR-2. Feil input er en del av sensorprøving. |
| 11 | 1.5, like lange navn, 320×160 | Samme utdaterte test som nr. 10. Dokumentert med samme feil- og breddekrav. | FR-3, NFR-2. Samme validering ved smal visning. |
| 12 | 1.7, ugyldig kostnadsbeløp | Utdatert test. Med panelet åpnet kan ugyldig beløp registreres, og bekreftelse gir fokus og beskrivelse på riktig felt. Dekker nå også at bekreftelse åpner et lukket panel. | FR-3, FR-4, FR-16 og NFR-2. Ugyldige kostnader hindrer kontrollert beregning. |
| 13 | Komponent V1/R1, to økonomiske brudd | Utdatert ordlyd og reell produktfeil. **Kontrollert vurdering** er riktig etikett. Den avgjørende prioriteten forsvant fra kortet. Viser nå prioriteten sammen med begge grunnene og uavrundede terskler. | FR-16–18, særlig FR-17. Sensor ser prioritet 3 ved kontrollert **Gå videre** og 2 ved kontrollert **Forkast**. |

Kostnadspanelet forblir åpent ved sletting av siste post slik at knappen for å legge til kan få fokus. I vinduer på høyst 200 px høyde ligger den samme 2 px fokusringen tett inntil overskriften. Testen sjekker både konturens stil og at hele konturen er innenfor den synlige flaten. Resultatkortet bruker prioriteten fra eksisterende kontrollert vurdering. [Økonomitester](../../../tests/e2e/financial-input.spec.ts) · [Resultattester](../../../tests/e2e/screening-result.spec.ts) · [Komponentprøve](../../../tests/components/screening-result.spec.ts)

Den bredere testen avdekket også to varianter av kostnadsfeilprøven som trengte det samme åpningstrinnet, en importprøve som forventet synlig PDF-velger i lukket dokumentpanel, og eldre resultatprøver som traff den samme manglende prioriteten. Importprøven åpner nå dokumentpanelet og sjekker PDF-filteret og at FINN-feltet er borte. [Test av offentlig importinngang](../../../tests/e2e/listing-import.spec.ts)

## Filer for innlevering

Del 1 bruker versjonert kode, README, begge fiktive PDF-er og sporbar kvalitetssikring med den aktive promptloggen.

| Lokal fil | Leveringsbeslutning |
| --- | --- |
| `2026-12-09-leveransekontroll-del1.md` og `session-01a25af6-0df7-7660-8bc3-69a6745a23eb.jsonl` | Beholdes lokalt. Gjelder `8d2e7ef`. Nyere kontroll er versjonert og gjelder oppdatert flyt. |
| `session-01a25b87-ea24-7113-a996-0f4d972c786d.jsonl` | Beholdes lokalt. Den eldre avklaringen om OpenAI-bruk er dekket av gjeldende README med kjørbar konfigurasjon og bruksgrenser. |
| `2026-12-09-refleksjonsrapport-del2.md`, `session-01a25b07-6cae-7561-9c42-3ca1f56ade3e.jsonl` og `refleksjonsrapport-del2/IBE160-del2-refleksjonsrapport.md` | Beholdes lokalt og holdes utenfor del 1. Studenten leverer del 2-rapporten separat i WISEflow. |
| `refleksjonsrapport-del2/.DS_Store` | Ignorert lokal systemfil. |

[Nyere prosessbevis](2026-12-10-endelig-leveransekontroll.md) · [README](../../../README.md)

## Ren gjennomkjøring av README

Klonet `d1729021c53e27f51126c77eaa0c92d6b1ef59aa` fra lokal Git med `--no-local`. Ved oppstart inneholdt klonen ingen arbeidsfiler fra utviklingsmappen. `npm ci` og `npm run build` bestod med Node 24.21.0 og npm 11.19.0. Installeringen lastet prosjektets Chromium 1248 via Playwright. Demoen kjørte med tom nøkkel på dokumentert alternativ port 3001 fordi port 3000 var opptatt. Ingen `.env`, private originaler eller kompilert lokal OCR-hjelper var tilgjengelig i klonen. Nettleserprøven blokkerte andre HTTP-opprinnelser og registrerte ingen slike forespørsler.

Begge filene ble valgt med **Last opp salgsoppgave** og SHA-256 samsvarte med versjonert fasit. Fjordgløttvegen ga **Gå videre** ved 6 % krav og 5,5 % rente med **6,12 %** etter drift og **3 213 kr/mnd**. Fjordgløttvegen ga **Forkast** både ved 7 % krav og ved 12 % rente med kravet tilbake på 6 %. På 12 % rente ble kontantstrømmen **−3 428 kr/mnd**. De kontrollerte utfallene viste også prioritet 3 og 2, med originalside 9 og 10 for begge TG2. Rognlysvingen ga **Innhent mer informasjon** med uavklart TG3 og ufullstendig rapportdekning. Kontrollert originalside 36 for badet og side 15 for de to juridiske forholdene. Oppskriften angir sidemerket under funnet slik at dokumentbeleggene på side 15 og 70 kan skilles. [PDF-er og fasit](../../../examples/salgsoppgave/fasit.md) · [Nettlesertest for faktisk import og kildeoppslag](../../../tests/e2e/prospectus-import.spec.ts)

`npm run lint` bestod. `npm test -- --maxWorkers=2` ga **2 256 bestått**, **8 hoppet over**. Komponentpakken ga **50 bestått**, inklusive V1/R1. Alle 29 prøver i økonomiskjemaet bestod, inklusive de tolv undersøkte nettleserprøvene. Importinngangen og alle tre sensorprøvene, inkludert endrede bytes med samme PDF-filnavn, bestod. Det eksisterende byggvarselet om JavaScript-bundlestørrelse kommer fortsatt. Kjøringen trenger et miljø som tillater lokale testservere og underprosesser. En foreløpig kjøring i en sandkasse uten slike tillatelser feilet i HTTP-prøver. Den rene regresjonen brukte lokal server og transport på loopback med tom eller fraværende API-nøkkel.

Dette er KI-assistert verifikasjon på macOS. Menneskelig S6 og generell dekning av vilkårlige salgsoppgaver har fortsatt separate bevisbehov i PRD og [sentral oversikt](../../implementation-artifacts/deferred-work.md).
