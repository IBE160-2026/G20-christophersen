# Oppfølging av TG2/TG3 før IBE160-fristen

Grunnlag `59cf45b`. Koderetting `29e39ce85684563da402e498734f0f01ce41c583`. Denne oppfølgingen bevarer den opprinnelige målingen og bruker de samme fem megler-PDF-ene med identisk SHA-256. [Opprinnelig leveransekontroll](2026-12-10-endelig-leveransekontroll.md#fem-nye-meglerdokumenter) · [Brukerbestilling](../prompts/2026-12-10-lokal-tg-retting.md)

## Hvor gradene falt bort

- **B** har lesbare bokstavgrader i en nummerert eierskifterapport. Navn og grad står i en felles overskrift. Observasjonen kommer under en egen etikett og kan starte på eller fortsette over neste side. Den tidligere detaljparseren ventet andre kombinasjoner av navngitt komponent, grad og avviksoverskrift. Derfor ble de lesbare gradene avvist selv når sidene var klare.
- **C** har grafiske gradssymboler i originalrapporten. Tekstlaget på rapportens oversiktsside 32 bevarer generell graderingstekst og komponentnavn. Det mangler ordrett kobling for hvert symbol. Meglerens lesbare sammendrag på s. 11 har derimot eksplisitte TG2/TG3-gruppeoverskrifter som den gamle sammendragsparseren ikke gjenkjente.
- **A, D og E** har lignende hull i koblingen mellom grader og tekst. A mangler pålitelig tekstbelegg for gradene i de undersøkte rapportsidene. D har lesbare, eksplisitte TG3-opplysninger i meglerens sammendrag, mens sidene i selve rapporten har ufullstendig tekst og enkelte tegnfeil. E har en navngitt TG2-rad i rapportens oppsummering med samme avvik omtalt uten grad på en tidligere side.

## Avgrenset retting

PAA kan nå lese navngitte, graderte observasjoner i den nummererte rapporttypen fra B. Koden krever lesbar side, den gjenkjennelige rapportoverskriften, eksplisitt samsvar mellom gradsifferet og gradsbeskrivelsen, en navngitt komponent og en avgrenset observasjon. Sammenkobling over et sideskift krever sammenhengende intern rapportpaginering og gjenkjennelige observasjonsmarkører. Brukeren får de fysiske PDF-sidene til både grad og observasjon. [Rapportparser](../../../src/backend/import/technical-report-rows.ts) · [Lokal binding](../../../src/backend/import/technical-risk.ts)

Sammendrag støtter avgrensede, eksplisitt graderte oppsett funnet i C, D og E. Graden og den tilhørende komponenten har hvert sitt ordrette sidebelegg. Opplysningene merkes som **Oppgitt i sammendrag**. Et grafisk symbol, en generell gradforklaring eller en usikker side tolkes ikke som en sikker grad. Kontrollert rapportdekning og screeningporten vurderes separat. [Sammendragsparser](../../../src/backend/import/technical-summary.ts) · [Regresjoner](../../../tests/unit/technical-risk.test.ts)

## Samme dokumenter i Chromium

Filene ble lastet opp via den ordinære investeringsoversikten i en ren kopi på macOS med Node 24.21.0. API-nøkkelen var tom, lokal OCR var utilgjengelig i kopien, generell liveimport var deaktivert og nettleseren sperret ekstern trafikk. Prøven registrerte ingen eksterne forespørsler eller sidefeil. Alle rapportdekningene var ufullstendige og viste **Innhent mer informasjon**. De tidligere resultatene for økonomifeltene var de samme for alle filene.

| Case | Direkte grad i rapportdetalj | Eksplisitt grad i sammendrag | Kontroll |
| --- | --- | --- | --- |
| A · `753be0a9` | Ingen | Ingen | De opprinnelige ugraderte indikasjonene består. 4,94 s til importstatus. |
| B · `bd3c4dad` | **2 TG3, 18 TG2** | Ingen nye rader | Alle de 20 forholdene i rapportfasiten samsvarer med grad og fysisk kildeside. Vinduer og støttemur er TG3 på fysisk s. 62 og 70. Noen TG2 har observasjon eller komponentbelegg på nabosiden. Klikk fra teknisk risiko åpnet fysisk s. 62. 5,44 s. |
| C · `4a864b37` | Ingen | **1 TG3, 2 TG2** | De tre forholdene fra rapportoversikten finnes som eksplisitte grader i meglerens tekst på fysisk s. 11. Klikk fra sammendragsfunnet åpnet s. 11. Grafiske rapportgrader er fortsatt uavklart. 4,36 s. |
| D · `a2a0204c` | Ingen | **2 TG3** | Etasjeskille og vaskerom har eksplisitte TG3 under felles overskrift på fysisk s. 4. TG2-listen har sideskift og tekst i flere spalter og er fortsatt uten verifisert lokal gradkobling. 3,27 s. |
| E · `4b371a4c` | Ingen | **1 TG2** | Våtromsgulv er oppgitt med TG2 i rapportens oppsummering på fysisk s. 71. 3,37 s. |
| Separat kopi fra B · `7204b8e1` | **2 TG3, 18 TG2** | Ingen nye rader | Lokal kopi av B-rapporten med 30 sider. De samme gradene er knyttet til egne fysiske sider. Eksempelvis åpnet stuevinduet fysisk s. 20 i den separate PDF-en. 1,58 s. |

Mot den tidligere opptalte fasiten for **B og C** vises nå alle 3 TG3 og alle 20 TG2. Blant disse er 2 TG3 og 18 TG2 direkte rapportfunn, mens 1 TG3 og 2 TG2 har meglerens sammendrag som opphav. Ingen ekstra grader kom med i den kontrollerte B/C-sammenligningen. D/E er punktkontroller med riktige nye sammendragstreff, og A har ingen ny grad. En samlet S2-godkjenning krever bredere data og primærgrader i grafiske og skannede rapporter.

## Tester

Bygg, typecheck og lint bestod. Sju målrettede nettlesertester bestod på den endelige koderettingens revisjon, inklusive tre screeningutfall, terskelprøver, raster og forskjellen mellom detalj og sammendrag. På forrige iterasjon bestod 27 nettlesertester og én valgfri, privat prøve ble hoppet over. En eldre enhetstest fanget at teksten for en ren navneliste var endret; den eksisterende ordlyden ble deretter bevart. Full Vitest-kjøring på den endelige koderettingens revisjon ga 2 247 beståtte og 8 hoppet over.
