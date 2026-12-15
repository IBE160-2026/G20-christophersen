# Kvalitetssikring av sensorprøven 15. desember 2026

Prøven gjelder [PAA sin lokale PDF-flyt](../../../README.md#sensorprøve-med-to-salgsoppgaver) ved innlevering. Den følger sensorveiledningens kriterier for kvalitetssikring, kjørbarhet og sporbarhet, og faglærerens krav om kildebaserte tall og tre begrunnede anbefalinger. Grunnlaget var `bb3c08a`, den allerede tilgjengelige innleveringsversjonen av `origin/main`. [Sensorveiledning, s. 2–5](../../reference/course/Sensorveiledning-IBE160-Del-1.pdf) · [Faglærerfeedback](../../planning-artifacts/prds/prd-IBE160-2026-10-10/oppfolging-prd-2026-11-19.md) · [Aktiv promptlogg](../prompts/session-01a276de-ed42-7ff2-9360-f897ea70f0a1.jsonl)

## Dokumentgrunnlag

- Fjordgløttvegen erstatter testfixturen `mixed-12.pdf` i sensoroppskriften. Det fiktive 12-siders eierseksjonsprospektet oppgir leiekontrakt, godkjent bruk, seksjonsbrøk, BRA, vedtektsgrense, spesifiserte omkostninger, løpende kostnader og en integrert rapport med to TG2-funn. `mixed-12.pdf` ligger fortsatt i regresjonsgrunnlaget. Den komplette offline-kontrollen bruker samme prinsipp som den tidligere syntetiske flyten. Bare PDF-versjonen med forventet SHA-256, entydig rapportområde, lesbare sider og to kildebelagte TG-funn får komplett dekning. Pris, funn og kildepeker trekkes ut fra de faktisk opplastede sidene. [Eksempel og fasit](../../../examples/salgsoppgave/fasit.md#fjordgløttvegen-14) · [Offline-adapter](../../../src/backend/import/offline-adapter.ts)
- Rognlysvingen beholder 100 sider, foto, borettslagsopplysninger og 42 rapportsider. Gebyrene for overføring og pant er spesifisert, og selgers omkostninger er tatt ut av kjøperens oppstilling. Fordelingen av felleskostnader og lånevilkår gjelder 2026. Den oppdaterte rapporten omfatter et kostnadsanslag ved TG3. Vedtektene avgrenser styregodkjenning mot lovens regler om bruksoverlating. De to lavoppløste fotoillustrasjonene beholdes som del av scenariet med ufullstendig dekning. [Resultater og kildesider](../../../examples/salgsoppgave/fasit.md#rognlysvingen-24b)

Dokumentene er fiktive og utformet etter vanlig norsk salgsoppgavestruktur. Prisoppstilling, tinglysingssatser, bruksoverlating og TG3-kostnadsanslag ble avstemt mot publiserte kilder. [Forbrukertilsynet, boligveilederen](https://www.forbrukertilsynet.no/wp-content/uploads/2024/02/boligveileder-oppdatert010224.pdf#page=10) · [Kartverket, gebyrer og dokumentavgift](https://www.kartverket.no/eiendom/dokumentavgift-og-gebyr/tinglysingsgebyr) · [Burettslagslova kapittel 5](https://lovdata.no/nav/lov/2003-06-06-39/kap5) · [Departementets tolkning av eierskiftegebyr](https://www.regjeringen.no/no/dokumenter/-4-6---henvendelse-om-borettslagsloven--4-6-om-gebyr-og-lignende/id2480951/) · [Departementets tolkning av korttidsutleie](https://www.regjeringen.no/no/dokumenter/-24-2-og-7-svar-pa-henvendelse-om-utleie-av-eierseksjon/id2895817/) · [Direktoratet for byggkvalitet, forskrift om tilstandsrapporter](https://www.dibk.no/regelverk/forskrift-til-avhendingslova-tryggere-bolighandel/)

## Uavhengig BMAD-review

Vurdering av testhull, struktur og språk ble gjennomført som separate, uavhengige lesninger. De adversarielle og grensetilfellebaserte lesningene leverte delresultater før modellkvoten stanset dem. Funnene ble beholdt og fulgt opp i en egen gjennomgang av de aktuelle PDF-sidene, importporten og nettleserflyten.

| Gjennomgang | Funn og behandling |
| --- | --- |
| Dokumentrealisme | Rognlysvingen side 12 oppga 2025 i brødtekst og 2026 ved beløpene. Side 68 skilte ikke kjøperens og selgers kostnader i tråd med side 11. Fjordgløttvegen beskrev bodens tilknytning ulikt i areal og leietekst. Rettet de tre tekststedene og kontrollert de regenererte sidene. |
| Grensetilfeller | Førsteoppskriften manglet eksplisitt kopiering av scenariotall samt venting på den oppdaterte annuiteten. Rente og avkastningskrav måtte settes tilbake før kontroll. Rettet oppskriften og kjørt den med begge kontrollerte utfallene. Årsbeløpet på 111 445,08 kr bruker PAA sin avrunding av månedsbeløpet til øre før annualisering. |
| Verifikasjon | Lagt til negativ prøve med samme filnavn og endrede bytes. Den nye filen går til ordinær import med ufullstendig dekning. Kontrollert juridiske kildeknapper separat for korttidsgrense, styregodkjenning og kjellerbod, og åpnet økonomikildene i begge PDF-ene. Kontrollert at dokumentimporten beholder Rognlysvingen sin sperre mot komplett resultat. |
| Offline-bevis | Playwright blokkerte og registrerte eksterne nettleserforespørsler. En separat prøve kjørte samme lokale importworker for begge PDF-ene med `fetch` og `Socket.connect` instrumentert. Det ble registrert null utgående forsøk på disse grensesnittene. Ingen API-nøkkel var tilgjengelig i workerne. |
| Struktur og språk | Skilt førstevurdering fra kontrollert resultat, samlet Fjordgløttvegens steg før bytte av bolig og brukt de faktiske knappetekstene. Fasit oppgir fysisk og trykt side særskilt og presiserer enheter og annuitetsformel. |
| PDF-layout | Gjennomgått alle 112 sider i kontaktark, og sentrale sider i full størrelse. Et tabellhode dekket siste tekstlinje på enkelte sider i første gjengivelse. Justert avstanden og gjengitt sidene på nytt. |

PAA viser fortsatt en bred tittel for utleiebegrensningen i Rognlysvingen. Kilden på side 15 avgrenser den til planlagt helårsutleie av hele leiligheten, og side 70 forklarer unntak. PAA gir også et mulig servituttsignal for alminnelig bruksrett på side 69. Dette er eksempler på eksisterende begrensninger i lokal juridisk tolkning og følger den [åpne dokument- og risikosaken](../../implementation-artifacts/deferred-work.md#sensordemo-2026-12-15).

## Nettleserresultater mot fasit

| PDF og handling | Resultat |
| --- | --- |
| Fjordgløttvegen, 6 % krav og 5,5 % rente | **Gå videre** i førstevurdering og etter rapport- og tallkontroll. 7,59 % brutto, 6,12 % etter drift og 3 213 kr/mnd. Begge TG2 åpnet riktig fysisk PDF-side, 9 og 10. |
| Fjordgløttvegen, 7 % krav, samme rente | **Forkast** i førstevurdering og kontrollert vurdering fordi avkastningen er under kravet. Kontantstrømmen er positiv. |
| Fjordgløttvegen, 6 % krav og 12 % rente | **Forkast** i førstevurderingen fordi kontantstrømmen er −3 428 kr/mnd. Avkastning etter drift er fortsatt 6,12 %. |
| Rognlysvingen, rapport åpnet og finansiering justert | **Innhent mer informasjon** med uavklart TG3 og ufullstendig dekning. Alle ni graderte funn samsvarer med fasiten. TG3 åpnet fysisk side 36, trykt side 12. Felleslånsbetalingen på 1 440 kr/mnd trekkes ut av driftsdelsummen og inngår én gang i finansieringen. Med egen årsdrift på 57 600 kr gir endring fra 5 % til 12 % rente 2 408 og −5 330 kr/mnd. Anbefalingen består ved begge rentene. |

[Automatisert nettleserprøve](../../../tests/e2e/prospectus-import.spec.ts) · [Uavhengig beregningsfasit](../../../examples/salgsoppgave/fasit.md)

## Regresjon og leveringsstatus

SHA-256 for PDF-ene som inngår i sluttprøven:

| PDF | SHA-256 |
| --- | --- |
| `fjordglottvegen-14.pdf` | `01a0dd7cb2a46c3c345dff9d7e6edaf1a34a1c711f2e1debe2d1a4705c6ba0f2` |
| `rognlysvingen-24b.pdf` | `8eb375e5d6f09ab877752857a2d52a322efa77eae43c2f3d2dbde4e3feb58bbf` |

Prøvd på macOS med Node 24.21.0, npm 11.19.0 og Playwrights låste Chromium, med `npm ci --offline` fra eksisterende npm-cache i en ren kopi. Kopien hadde ingen `.env`, private kilde-PDF-er eller lokal OCR-hjelper. `npm run lint` og `npm run build` bestod. Bygget viser prosjektets eksisterende størrelsesvarsel for JavaScript-bundlen. Regenerering ga byteidentiske eksempel-PDF-er.

`npm test -- --maxWorkers=2` bestod med **2 256 tester** i 110 filer og **8 hoppet over**. Et tidligere forsøk med samtidig nettleserkjøring traff fire tidsgrenser. Den siste prøven ble kjørt med uendrede testfrister og uten konkurrerende nettleserkjøring.

Den brede Playwright-kjøringen ble avbrutt etter tolv feil i det eldre økonomiskjemaet. Alle tolv ble gjenskapt i en kopi av `bb3c08a`. Den avgrensede nettleserregresjonen omfattet appskall, investeringsoversikt, eiendomsrisiko og salgsoppgaveimport. 42 tester bestod i den kjøringen, og én privat prøve ble hoppet over. Én test hadde feil forventning til formateringen av 7 %-kravet. Etter rettingen og siste PDF-gjengivelse bestod alle tre sensorprøvene, inkludert prøven med endret PDF-innhold. Tre dev-tester bestod. Av 50 komponenttester bestod 49. Feilen i `screening-result.spec.ts` forventer den eldre resultatetiketten og ble gjenskapt på `bb3c08a`.

Et forsøk på prosessomfattende nettverkssperre blokkerte også macOS-kommandoen for lokal minnemåling. Nettleserprøven ble derfor kjørt i den normale lokale prosessprofilen med ekstern nettlesertrafikk sperret i Playwright. Den separate kontrollen av importworkerens transport kjørte uten nøkkel og med sperret `fetch` og sockets.

**Vurdering:** De to versjonerte PDF-ene og README-oppskriften er leveringsklare som offentlig sensorgrunnlag. De tre anbefalingene, kildeoppslagene og finansieringen er observert gjennom vanlig opplasting og brukerhandlinger. Ufullstendig dekning i Rognlysvingen har fortsatt riktig kontrollsperre. Prøven gjelder de to oppgitte PDF-ene og bekrefter ikke generell rapportdekning eller S6 med en ekstern deltaker.
