# Property Acquisition Agent — IBE160, G20

PAA hjelper en privat eiendomsinvestor med førstevurdering av **ett boligutleieobjekt**. Last opp en salgsoppgave som PDF, kontroller dokumentets økonomi og risikofunn mot originalsidene, og prøv leie, drift og finansiering. Beregningene og screeningreglene utføres i vanlig kode. Investoren tar beslutningen.

**Leveransestatus 6. november 2026:** Lokal PDF-analyse og investeringsoversikt er ferdig innenfor det dokumenterte omfanget. Generell semantisk KI-analyse av importerte dokumenter er deaktivert. Demoen nedenfor trenger **ingen API-nøkkel, miljøfil, privat PDF, konto eller betalt tjeneste**. Tekstregler, lokale leiereferanser og valgfri lokal OCR er ikke en språkmodellanalyse. Historiske live-prøver og eldre demo med lagrede, fiktive uttrekk er egne bevis.

[Desktopbilde](.docs/process/leveranse-2026-11-06/oversikt-desktop.png) og [mobiløkonomi](.docs/process/leveranse-2026-11-06/okonomi-mobil.png) viser bare fiktive demonstrasjonsdata.

Start med [leveranserapport og vurderingsgrunnlag](.docs/process/leveranse-2026-11-06/rapport.md), [prosess og KI-styring](.docs/process/leveranse-2026-11-06/prosess-og-ki.md) og [gjeldende scope, arkitektur og krav–kode–test](.docs/process/leveranse-2026-11-06/produkt-og-sporbarhet.md).

[PRD-oppfølging 19. november](.docs/planning-artifacts/prds/prd-IBE160-2026-10-10/oppfolging-prd-2026-11-19.md) avstemmer faglærerens kommentarer mot krav og kode. I [brukertesten 8. desember](.docs/process/evaluering/brukertest-2026-12-08/rapport.md) bestod én ekstern deltaker **5 av 5 oppgaver uten hjelp på 11 minutter**, inklusive filsøk. [Testprotokollen](.docs/process/evaluering/testprotokoll-del1-2026-11-19.md) beskriver også den separate README-prøven og tidsstudien.

[Sluttkontrollen 10. desember](.docs/process/arbeidsokter/2026-12-10-endelig-leveransekontroll.md) viser alle tre screeningutfall med den fiktive salgsoppgaven, ren oppstart og kravstatus. Fem ekte meglerdokumenter ga kildebelagte deluttrekk og ufullstendig teknisk dekning.

## Installer og start

Forutsetninger: **Node.js 24.21.0 og npm 11.19.0**, låst i `.nvmrc`, `package.json` og `package-lock.json`. Bruk eksempelvis `nvm install` og `nvm use` hvis nvm allerede er installert. nvm er valgfritt. Python, database, Docker og global Vite trengs ikke.

```sh
git clone https://github.com/IBE160-2026/G20-christophersen.git
cd G20-christophersen
node --version
npm --version
npm ci
npm run build
ANALYSIS_MODE=demo OPENAI_API_KEY= npm run demo
```

Versjonskommandoene skal vise `v24.21.0` og `11.19.0`. Åpne **http://127.0.0.1:3000**. Du skal se investeringsoversikten med **Last opp salgsoppgave** og ukjente verdier. Stopp serveren med **Ctrl+C**. Installasjon trenger nett til npm-registeret; den lokale demonstrasjonen trenger ikke eksternt nett. Kommandoene over bruker en macOS-/Linux-terminal. Windows er ikke verifisert; bruk eventuelt et tilsvarende POSIX-miljø.

Port 3000 må være ledig. `PAA_PORT=3001 ANALYSIS_MODE=demo npm run demo` bruker en annen port. Ved «Bygget app mangler»: kjør `npm run build`. Etter kodeoppdatering: stopp serveren, bygg på nytt og start igjen; en gammel backend oppdateres ikke ved sidelasting. npm kan varsle om det valgfrie macOS-scriptet til `fsevents`; dette hindret ikke verifisert installasjon/build. Vites chunkvarsel er dokumentert i testbeviset.

## Sensorprøve med to salgsoppgaver

Start demoen som beskrevet over. Velg **Last opp salgsoppgave** og vent på **Dokumentuttrekk klart** etter hver opplasting. For å sjekke et funn, velg **Se alle funn og kilder**, utvid funnet og velg **Se originalkilde**. Lukk med Esc.

### Fjordgløttvegen – Gå videre og Forkast

1. Last opp [fjordglottvegen-14.pdf](examples/salgsoppgave/fjordglottvegen-14.pdf). Åpne **Juster leie og drift**. Skriv **186 000** i **Forventet leie per år (kr)**, **36 000** i **Samlet eierbetalt drift per år (kr)** og **2026** i **År for forutsetningene**. Velg **Bruk som ubekreftede forutsetninger**. Sett egenkapital **1 000 000 kr**, rente **5,5 %**, nedbetalingstid **25 år** og minste avkastning etter drift **6 %**. Førstevurderingen blir **Gå videre** med **7,59 %** bruttoyield, **6,12 %** etter drift og **3 213 kr/mnd** i kontantstrøm før skatt.
2. Øk minste avkastning til **7 %**. Førstevurderingen blir **Forkast** fordi 6,12 % er under kravet. Sett kravet tilbake til **6 %** og prøv **12 %** rente. Nå gir negativ kontantstrøm på **−3 428 kr/mnd** anbefalingen **Forkast**. Avkastningen etter drift er fortsatt **6,12 %**.
3. Kontroller korttidsgrensen på **60 døgn per år** på fysisk side **5**. Scenarioet bruker langtidsleien fra samme side.
4. Sett renten tilbake til **5,5 %** og vent på **3 213 kr/mnd**. Åpne **Kontroller grunnlaget for screening**. Velg **Kopier tall fra investeringsoversikten**, sjekk tallene og velg **Bekreft tallgrunnlaget**. Sjekk at rapporten gjelder riktig bolig, og at alle sider og tilstandsgrader er med på fysiske PDF-sider **6–11**. Kryss av for begge kontrollene. Åpne og bekreft de to TG2-funnene på side **9 og 10**. Velg **Bekreft gjeldende liste** og **Beregn og vis resultat**. Kontrollert vurdering blir **Gå videre**. Med **Endre tallgrunnlag** kan du sette minste avkastning til **7 %**, bekrefte økonomien igjen og beregne **Forkast**.

### Rognlysvingen – Innhent mer informasjon

Last siden på nytt og last opp [rognlysvingen-24b.pdf](examples/salgsoppgave/rognlysvingen-24b.pdf). Førstevurderingen blir **Innhent mer informasjon** på grunn av uavklart TG3 og ufullstendig rapportdekning. Åpne **Se alle funn og kilder**. Kontroller **1 TG3 og 8 TG2**, og åpne badets TG3 på fysisk side **36**, trykt side **12**, for å se kostnadsanslaget på **180 000–280 000 kr inkl. mva.** Velg så funnene om styregodkjenning og kjellerbod som er merket **fysisk PDF-side 15**. Der står vilkåret for helårsutleie og kjellerbodens godkjente bruk.

Fjordgløttvegens versjonerte, manuelt gjennomgåtte rapport gir komplett dekning i offline-kontrollen. Rognlysvingen bruker ordinær lokal tolkning med synlige begrensninger. [Fasiten](examples/salgsoppgave/fasit.md) viser fysiske sidetall, låneberegninger og en egen finansieringsprøve med fellesgjeld. [Sluttkontroll og BMAD-review](.docs/process/arbeidsokter/2026-12-15-sensordemo.md) · [Regresjonsgjennomgang og ren README-prøve](.docs/process/arbeidsokter/2026-12-15-regresjonsgjennomgang.md)

## Hva tallene og analysen betyr

**Økonomi:** Tre hovedtall: bruttoyield, avkastning etter drift og månedlig kontantstrøm. Bruttoyield = årsleie/prisgrunnlag. NOI = årsleie − årsdrift. Avkastning etter drift = NOI/prisgrunnlag, før finansiering og skatt. Kontantstrøm = (NOI − årlige renter/avdrag)/12. Samlet kapitalbehov inkluderer kjøpsomkostninger og fellesgjeld; yieldgrunnlaget utelater omkostningene. Standardscenarioet er 80 % samlet belåning, 6 % rente og 360 måneder. Det er et redigerbart eksempel, ingen lånegodkjenning. Dokumentets driftsdelsum er foreløpig; egen totaldrift erstatter delsummen og legges ikke oppå den. Dokumentdelsum merkes «Foreløpig · kun dokumentert delsum»; dette er ikke full nettoavkastning. Blank drift gir ukjent avkastning etter drift og kontantstrøm. Skatt, ledighet, særskilte reparasjonstiltak, salg og verdiendring inngår ikke.

**Leie:** Lokale publiserte gruppereferanser fra Hybel/Menon, Utleiemegleren/NTB og et SSB-snapshot er datert og kildebelagt. De er ingen individuell markedsvurdering eller faktisk leieavtale. Manglende kommune/rom/type eller konflikt gir synlige begrensninger. [Kilder og metode](.docs/implementation-artifacts/leieagent-lokale-referanser.md).

**Dokumenter og risiko:** Importgrensen er 200 sider / 50 MiB, med ressursvern og eksplisitte uleste/usikre sider. Lokal juridisk/teknisk tekstanalyse har delvis dekning og kontrollerer ikke grunnbok, byggesaksarkiv eller lovlig utleie. Grafiske grader, ukjente oppsett og fortsettelser kan gi mangler. Ingen generell garanti om å finne alle TG2/TG3 i vilkårlige PDF-er gis. Komplett teknisk screening krever fortsatt egne kontrollporter. Den eldre separate rapportflyten har en annen 30-siderskontrakt.

**KI og data:** Vanlig PDF-import behandles lokalt. Frontend holder original og aktiv vurdering midlertidig; importens midlertidige serverfiler ryddes etter request. Ingen språkmodell kontaktes i standarddemoen. Bevarte økonomihjelpere gir forberedte pakker 15 minutters gyldighet; pakker kan bli liggende i serverminnet til neste forberedelsesrequest, utskifting eller serverstopp. Særskilt godkjent live-bruk kan skrive private resultat-/budsjettfiler. Eldre live-ruter er ikke globalt fjernet av `ANALYSIS_MODE=demo`. Kjør uten API-nøkkel som beskrevet; ikke aktiver betalte hjelpere under sensorprøven. [Presis status og arkitektur](.docs/process/leveranse-2026-11-06/produkt-og-sporbarhet.md).

## Tester og utvikling

Stopp demoen før testene. Installer korrekt Chromium mens nett er tilgjengelig:

```sh
npx playwright install chromium
npm run typecheck
npm run lint
npm test
npm run test:components
npm run test:e2e
```

Kjør sekvensielt fra reporoten med port 3000 ledig. `test:e2e` bygger og starter/stopper først bygget demo, deretter dev. `PAA_E2E_PORT=3001 npm run test:e2e` velger annen testport. Testserverne setter eksplisitt demo og tom API-nøkkel. Vanlige tester bruker fiktive PDF-er, lokale data og kontrolladaptere; ingen betalt KI trengs. Playwright laster Chromium lokalt. På Linux kan systembiblioteker kreve `npx playwright install --with-deps chromium`; Linux er ikke egenprøvd.

Private originalprøver og native macOS-OCR er valgfrie og hoppes over uten sine forutsetninger. **Skip er ikke beståtte prøver.** [Testresultater og bevisgrenser](.docs/process/leveranse-2026-11-06/teknisk-og-test.md) skiller offentlig regresjon, syntetisk fasit, historisk live og private originaler. Feilspor ligger ignorert i `test-results/`; åpne en faktisk `trace.zip` med `npx playwright show-trace <sti>`.

Utvikling: `ANALYSIS_MODE=demo npm run dev` på samme lokale adresse; backendendringer krever omstart. Valgfri grafisk PDF-analyse på macOS: `npm run prepare:visual` bygger en ignorert PDFKit/Vision-hjelper med Apples `swiftc`. Det sender ingen dokumenter ut og er **ikke nødvendig** for den offentlige demoen. [.env.example](.env.example) viser hemmelighetsfri standardkonfigurasjon; serveren leser ikke `.env` automatisk.

## Struktur og dokumentasjon

| Mappe | Ansvar |
| --- | --- |
| `src/domain/`, `src/contracts/` | Rene beregnings-/screeningregler og delte validerte kontrakter. |
| `src/frontend/`, `src/presentation/` | React, midlertidig økt, kontroll, original-PDF og tallpresentasjon. |
| `src/backend/` | Lokal Express-server, PDF-workers, import og bevarte adaptergrenser. |
| `tests/` | Unit/integrasjon, komponent/E2E, fiktive PDF-er og forhåndsdefinert fasit. |
| `.docs/planning-artifacts/`, `.docs/specs/` | Brief, PRD, UX, arkitektur og kravhistorikk. |
| `.docs/implementation-artifacts/` | Spesifikasjoner, verifikasjon/review og [eneste sentrale oversikt over utsatt arbeid](.docs/implementation-artifacts/deferred-work.md). |
| `.docs/process/` | Brukerpromptlogger, arbeidsøkter og [leveransekontroll](.docs/process/leveranse-2026-11-06/rapport.md). |
| `private/` (ignorert) | Eventuelle egne originaler, OCR-hjelper og private test-/budsjettfiler; distribueres ikke. |

Plan: [Product Brief](.docs/planning-artifacts/briefs/brief-IBE160-2026-09-15/brief.md), [PRD](.docs/planning-artifacts/prds/prd-IBE160-2026-10-10/prd.md), [arkitektur](.docs/planning-artifacts/architecture/architecture-IBE160-2026-10-14/ARCHITECTURE-SPINE.md), [godkjent Konsept A](.docs/planning-artifacts/ux-designs/ux-IBE160-2026-10-30/DESIGN.md). [Gjeldende avstemming](.docs/process/leveranse-2026-11-06/produkt-og-sporbarhet.md) forklarer endringene fra opprinnelig v1; gamle dokumenter er historiske bevis, ikke løfter om at alle planer er oppfylt. [Promptmekanismen](.docs/process/prompts/README.md) logger brukerens instrukser, ikke fullstendige samtaler.

S2/live gjelder bare sitt kontrollerte utvalg. S5 er avsluttet med akseptert avvik, og tidsbesparelse er fortsatt udokumentert. **S6 er åpen.** Kjørbarhet er prøvd i en [KI-assistert ren klon](.docs/process/leveranse-2026-11-06/ren-klon.md). Full README-installasjon, demo og testkjøring med en ekstern deltaker er fortsatt uverifisert.

Grunnlag: [Sensorveiledning IBE160 del 1](.docs/reference/course/Sensorveiledning-IBE160-Del-1.pdf), [faglærerfeedback](.docs/planning-artifacts/briefs/brief-IBE160-2026-09-15/tilbakemelding-product-brief.md) og [AGENTS.md](AGENTS.md). Prosjekt i **IBE160 Programmering med KI**, Høgskolen i Molde, høsten 2026. Medlem: Mads Semb Christophersen. Startstrukturen bygger på Vites React/TypeScript-starter; tredjepartsavhengigheter beholder sine egne lisenser.
