# Selvstendig brukertest av PAA 8. desember 2026

Én ekstern testperson bestod **5 av 5 oppgaver uten hjelp**. Samlet målt tidsbruk var **11 minutter**. Testpersonen opplyste at en del av tiden gikk til å finne salgsoppgaven på Macen, og at resten var enkelt og greit. Det er ikke oppgitt hvor mye tid filsøket tok. Totalen gjengis som målt.

Kildegrunnlag, oppgitt testmiljø og manglende registreringer står i [manifestet](manifest.md). Rapporten bruker dokumentasjonsfeltene fra [testprotokollen](../testprotokoll-del1-2026-11-19.md) for en egen brukertest.

## Oppgaver og akseptansestatus

| Oppgave | Registrert resultat | Bevis for [PRD-kriteriene](../../../planning-artifacts/prds/prd-IBE160-2026-10-10/prd.md) |
| --- | --- | --- |
| Importere salgsoppgaven som PDF | Bestått uten hjelp | UJ-1 steg 1 og FR-6 punkt 1. Vellykket PDF-import i hovedflyten. |
| Identifisere økonomiske nøkkeltall | Bestått uten hjelp | UJ-1 steg 2 og FR-18 punkt 1. Nøkkeltallene kunne identifiseres i oversikten. S1s beregningstoleranser ble ikke vurdert i det innrapporterte resultatet. |
| Justere leie og finansiering | Bestått uten hjelp | UJ-1 steg 2, FR-1 punkt 3 og FR-12 punkt 4. Brukeren kunne endre de prøvde scenarioforutsetningene. |
| Identifisere juridisk og teknisk risiko med originalkilder | Bestått uten hjelp | FR-8 punkt 1 og FR-18 punkt 1, med avgrenset støtte til S4. Originalkildene kunne brukes i oppgaven. Fullstendighet og treffsikkerhet mot dokumentfasit er ikke vurdert her. |
| Forstå investeringsanalysen | Bestått uten hjelp | FR-18 punkt 1 og NFR-2. Oppgavens forståelsesmål ble nådd i dette forsøket. Individuelle svar og kodet etterintervju er ikke oppgitt. |

Bestått gjelder de fem oppgavene slik de er rapportert. Testen støtter brukbarheten til de prøvde delene av brukerreisen og NFR-2. S1s beregningspresisjon, S2s TG2/TG3-dekning, S3s regel- og feilvarianter og de øvrige delene av S4 har ingen ny full akseptanse fra denne økten.

## Kjørbarhet og tid

**S6 / NFR-3, Story 5.4: fortsatt åpen.** Testen bekrefter at en annen person kunne bruke PAA selvstendig til de fem oppgavene. Kravet omfatter en versjonsbundet README-kjøring i rent miljø, hele den offentlige demoen og de dokumenterte lokale testene. Den tidligere [rene klonen](../../leveranse-2026-11-06/ren-klon.md) er separat KI-assistert installasjons- og kjørbarhetsbevis.

| [Story 5.4](../../../planning-artifacts/epics.md#story-54-la-en-annen-person-gjennomføre-readme-basert-ren-kjøring) | Vurdering av innrapportert bevis |
| --- | --- |
| AC1 – installasjon og oppstart | Uverifisert. Ren klon, versjon, miljø, README-steg og installasjons-/oppstartsutfall er ikke registrert. |
| AC2 – full lokal demo uten eksternt nett | Uverifisert. Demooppsett, nettgrense og forutsetninger for nøkkel-/kontofri kjøring er ikke registrert. |
| AC3 – godkjent kontrollert demoflyt | Delvis overlapp. Endring av finansiering og bruk av originalkilder er bestått i brukertesten. Alle tre anbefalinger, kontrollsteg og TG3-håndtering er ikke dokumentert for deltakeren. |
| AC4 – kjøring av README-testene | Uverifisert. Kommandoer og testresultater er ikke registrert for deltakeren. |
| AC5 – avvik, retting og rekontroll | Uverifisert. Grunnlaget omfatter ingen fullført README-prøve med eventuell retting og rekontroll. Kommentaren om filsøk dokumenterer friksjon i økten. Årsaken er ikke knyttet til en påvist feil i appen eller README. |

**S5 og tidsbesparelse.** De 11 minuttene gjelder denne ene brukertesten, inklusive filsøk. Målepunktene for S5 er ikke registrert. [S5-W1](../../../implementation-artifacts/story-4-5-s5-waiver-2026-10-27.md) står som akseptert avvik. Den planlagte [manuell/PAA-sammenligningen](../testprotokoll-del1-2026-11-19.md#prøve-b-manuell-vurdering-mot-dagens-lokale-paa) har ingen gyldige par fra økten. Tidsbesparelse kan derfor ikke beregnes.

## Betydning for del 1 og A

Testen styrker særlig **design og brukeropplevelse (10 %)**. En ekstern person fant fram gjennom import, økonomi, scenario, kilder og investeringsanalyse uten hjelp. For **funksjonalitet og omfang (20 %)** viser den at hovedoppgavene lot seg gjennomføre i praksis i dette forsøket. For **kvalitetssikring og testing (15 %)** tilfører den dokumentert manuell prøving ved siden av de tekniske testene. **README og kjørbarhet (10 %)** vurderes fortsatt mot ren installasjon, oppstart og testkjøring. Sensorens veiledende 15–20 minutter gjelder rimelig innsats for å få appen i gang. [Sensorveiledningen, s. 1–6](../../../reference/course/Sensorveiledning-IBE160-Del-1.pdf).

En tryggere A-vurdering trenger først og fremst bevis for en komplett og stabil dokumentflyt innenfor godkjent omfang. Kontroller uttrekk og kilder mot uavhengig fasit på flere relevante PDF-oppsett, inklusive TG2/TG3, juridiske indikasjoner og feilsituasjoner. Fullfør en README-basert S6-prøve på leveranserevisjonen og registrer faktiske kommandoer, utfall og eventuelle avvik. Ett oppgaveforsøk gir begrenset grunnlag for å vurdere brukervennlighet på tvers av brukere og situasjoner. En manuell referanse trengs hvis prosjektet skal hevde spart tid. [Faglærerens PRD-tilbakemelding, pkt. 4.5](../../../planning-artifacts/prds/prd-IBE160-2026-10-10/tilbakemelding-prd.md), [gjeldende status](../../../implementation-artifacts/deferred-work.md).

Sensor vurderer del 1 samlet. Prosess og KI-styring veier 30 %, og den veiledende terskelen for A er 4,50. Brukertesten forbedrer bevisgrunnlaget for de prøvde delene av produktet. Den foreløpige [leveransevurderingen fra 6. november](../../leveranse-2026-11-06/rapport.md#gjenværende-mangler-og-foreløpig-karakter) omregnes ikke på grunnlag av én økt. Veiledningen setter verken et bestemt deltakerantall eller et krav om målt tidsgevinst for A. [Sensorveiledningen, s. 1–7](../../../reference/course/Sensorveiledning-IBE160-Del-1.pdf).
