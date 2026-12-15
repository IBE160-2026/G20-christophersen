"""Generate the fictional Fjordgløttvegen prospectus and integrated report."""

from generer import ROOT, SMALL, Prospectus

NAME = "Fjordgløttvegen 14"
ADDRESS = f"Adresse: {NAME}, 6412 Molde"
OUT = ROOT / "fjordglottvegen-14.pdf"


def page(pdf, section, title, entries):
    pdf.start(section, title)
    for heading, text in entries:
        pdf.line(heading, bold=True)
        pdf.text(text, space=22)
    pdf.finish()


def sales_prospectus(pdf):
    pdf.start("Fiktiv salgsoppgave / Molde", NAME)
    pdf.line("3-roms selveier  /  62 m² BRA-i  /  Balkong", 14, True, space=32)
    pdf.text("Gjennomgående leilighet i andre etasje. Eksisterende leieforhold følger handelen. Egen kjellerbod og tilgang til felles sykkelrom.")
    pdf.rule()
    pdf.ledger([("Nøkkeltall og boligbeskrivelse", "2–3"), ("Kjøps- og driftsøkonomi", "4"),
                ("Godkjent bruk, vedtekter og leieforhold", "5"), ("Integrert tilstandsrapport", "6–11"),
                ("Selgeropplysninger og kilder", "12")], value_title="Fysisk PDF-side")
    pdf.text("Øvingsdokument for PAA, desember 2026. Adresse, eiendom, avtaler, befaring og beløp er fiktive. Rapporten har egen trykt sidenummerering.", SMALL)
    pdf.finish()

    pdf.start("Salgsoppgave / nøkkeltall", "Boligen i korte trekk")
    for fact in [ADDRESS, "Kommune: Molde", "Eierform: eierseksjon", "Boligtype: Leilighet", "Antall rom: 3",
                 "BRA-i: 62 m2", "Byggeår: 2009", "Prisantydning: 2 450 000 kr", "Totalpris: 2 512 340 kr"]:
        pdf.line(fact, space=26)
    pdf.text("Seksjon 7 i det fiktive sameiet Fjordgløtt terrasse. Eierbrøk 62/744. Salget omfatter leiligheten og en ekstern kjellerbod. Parkering fordeles ved søknad til sameiet.")
    pdf.finish()

    pdf.start("Salgsoppgave / boligbeskrivelse", "Areal og rom")
    pdf.text("Entréen fører til bad, to soverom og en stue med åpent kjøkken. Fra stuen er det utgang til en vestvendt balkong. Både avtrekk fra badet og tilluft fra spalteventiler inngår i byggets opprinnelige ventilasjonsløsning.")
    pdf.ledger([("BRA-i: leiligheten", "62 m²"), ("BRA-e: kjellerbod", "5 m²"),
                ("BRA: samlet bruksareal", "67 m²"), ("TBA: åpen balkong", "8 m²")], "Areal", "Oppmålt")
    pdf.text("Kjøkkenfronter er fra byggeåret. Integrerte hvitevarer og garderobeskap følger med. Bygningssakkyndig registrerte fuktsvelling under kjøkkenvasken og slitasje på et vindu. Se rapportens fysiske sider 9–10.")
    pdf.finish()

    pdf.start("Salgsoppgave / økonomi", "Pris og løpende kostnader")
    for fact in ["Prisantydning: 2 450 000 kr", "Fellesgjeld: 0 kr", "Omkostninger: 62 340 kr",
                 "Totalpris: 2 512 340 kr"]:
        pdf.line(fact)
    pdf.rule()
    pdf.line("Omkostninger:", bold=True)
    for entry in ["kr 61 250,- (Dokumentavgift)", "kr 545,- (Tinglysing av skjøte)",
                  "kr 545,- (Tinglysing av ett pantedokument)", "kr 62 340,- (Omkostninger totalt)"]:
        pdf.line(entry)
    pdf.text("Dokumentavgiften tar utgangspunkt i prisantydningen som antatt markedsverdi. Gebyret for pant gjelder lånefinansiert kjøp. Valgfri kjøperforsikring inngår ikke.", SMALL)
    pdf.rule()
    pdf.line("Felleskostnader: 2 700 kr per måned i 2026", bold=True)
    pdf.text("Sameiet har ikke lån. Felleskostnadene dekker bygningsforsikring, kommunale avgifter, forvaltning og vanlig felles vedlikehold. Leietaker betaler strøm og bredbånd etter egen avtale. Eier må budsjettere for vedlikehold inne i leiligheten.")
    pdf.finish()

    page(pdf, "Salgsoppgave / bruk og rettigheter", "Utleie og godkjent bruk", [
        ("Godkjent bolig", "Ferdigattest datert 19.10.2009 ligger til grunn. Planen fra byggesaken viser én bolig med to soverom. Kjellerboden følger leiligheten som eksternt bruksareal og brukes til oppbevaring."),
        ("Vedtekter og utleie", "Korttidsutleie av hele seksjonen er begrenset til 60 døgn i året etter sameiets vedtekter. Grensen gjelder utleie i inntil 30 døgn sammenhengende. Utdraget regulerer korttidsutleie. Ordinær langtidsutleie kan videreføres, og styret skal få kontaktopplysninger til leietaker."),
        ("Leieavtale som følger handelen", "Leieforholdet gjelder hele leiligheten med bod og løper til 31.08.2028. Leie etter avtalen er 15 500 kr per måned i desember 2026. Oppgitt leie er kontraktsbeløp. Ved eierskifte avregnes innbetalt leie, og depositumskontoen håndteres sammen med banken."),
    ])


def report_page(pdf, number, title, entries):
    pdf.report_header(title)
    for label, text in entries:
        pdf.line(label, bold=True, space=18)
        pdf.text(text, space=16)
    pdf.finish(number)


def technical_report(pdf):
    pdf.report_header(NAME)
    for fact in [ADDRESS, "Befaringsdato: 17.11.2026", "Rapportdato: 20.11.2026"]:
        pdf.line(fact)
    pdf.text("Bygningssakkyndig: Fjordmåling Takst (fiktivt foretak). Oppdraget gjelder seksjonens innvendige arealer, balkongen, kjellerboden og tilgjengelig del av fellesarealet.")
    pdf.text("Befaring gjennomført med leietaker til stede. Dagens bruk er sammenholdt med byggesakstegningen. Registreringene på de neste sidene er konstruert for demobruk.")
    pdf.finish(1)

    report_page(pdf, 2, "Areal og undersøkelsesmetode", [
        ("Areal", "Lasermål i tilgjengelige rom. Bruksareal og areal utenfor boligen er spesifisert i prospektet. Faste sjakter og innvendige vegger er håndtert i arealberegningen."),
        ("Metode", "Synlige flater og tilgjengelige installasjoner er besiktiget. Vann er tappet ved sluk og kjøkkenvask. Fall mot sluk ble kontrollert med vater. Ventilasjonsåpningene var åpne under befaring."),
        ("Avgrensning", "Rapporten gjelder denne seksjonen. Byggets felles tak og fasader følges opp i sameiets plan. Tilgjengelige elektriske opplysninger er kontrollert visuelt og ved dokumentgjennomgang."),
    ])

    report_page(pdf, 3, "Bad, rør og ventilasjon", [
        ("Bad - TG1", "Badet er oppgradert i 2018, med faktura for arbeid, foto av ny membran og samsvarserklæring for varmekabler. Fall til sluket ble målt til 22 mm fra terskel. Det ble ikke observert vannansamling ved en kort vannprøve."),
        ("Fuktkontroll", "Måling gjennom kontrollhull i veggen fra garderoben viste 10 vektprosent i tilgjengelig treverk nær dusjsonen. Målingen gjelder kontrollpunktet på befaringsdatoen."),
        ("Vann, avløp og luft - TG1", "Tilgjengelige koblinger var tørre ved tapping. Avstengningsventil er merket og tilgjengelig. Avtrekk var virksomt med spalten under døren åpen."),
    ])

    report_page(pdf, 4, "Kjøkken", [
        ("Kjøkkeninnredning TG2 - Vesentlige avvik", ""),
        ("OBSERVASJON", "Det er lokal fuktsvelling i skapbunnen under kjøkkenvasken. Kontroll med vann i vasken viste tørre koblinger på befaringen. Merket stammer ifølge selger fra en vannlås som ble skiftet i 2023."),
        ("KONSEKVENS", "Skapbunnen har varig svelling. Synlig område var tørt ved kontroll. Et nytt drypp kan skade den samme bunnen og tilstøtende materiale."),
        ("ANBEFALT TILTAK", "Skift skapbunnen ved ordinært vedlikehold. La koblingene være tilgjengelige for ettersyn, og monter dryppbrett ved utskifting."),
    ])

    report_page(pdf, 5, "Vinduer og balkong", [
        ("Vinduer i stue TG2 - Vesentlige avvik", ""),
        ("OBSERVASJON", "Ytre hjørne på stuevinduet har avflasset maling og begynnende oppsprekking i fugemassen. Trevirket var fast ved kontroll. De øvrige vinduene fungerte normalt ved åpning og lukking."),
        ("KONSEKVENS", "Åpen fuge kan slippe regnvann inn mot karmen. Overflatebehandling og ny fuge kan begrense videre slitasje."),
        ("ANBEFALT TILTAK", "Meld forholdet til sameiet for vedlikehold etter vedtektene. Skrap, behandle og tett det berørte hjørnet."),
        ("Balkong - TG1", "Rekkverket satt fast ved lett trykk. Avrenningen var åpen og dekket hadde slitasje etter normal bruk."),
    ])

    report_page(pdf, 6, "Øvrige forhold og oppfølging", [
        ("Innvendige flater og bod - TG1", "Gulv og dører hadde vanlige bruksspor. Observerte flater i kjellerboden var tørre på befaringsdagen. Radonprotokoll etter vintermåling i leiligheten oppgir 38 Bq/m³."),
        ("Elektriske opplysninger", "Kursliste og samsvarserklæring fra badearbeidet var tilgjengelige. Sikringsskapet er vurdert visuelt uten demontering. Det er fremlagt kontrollrapport fra 2024 uten åpne pålegg."),
        ("Oppfølging", "Skapbunn og vindusfuge følges opp med ordinært vedlikehold. Rapportens observasjoner er avgrenset til befaringen og det fiktive dokumentgrunnlaget oppgitt på neste side."),
    ])


if __name__ == "__main__":
    prospectus = Prospectus(OUT, NAME, "FG-26071", 6)
    sales_prospectus(prospectus)
    technical_report(prospectus)
    page(prospectus, "Salgsoppgave / vedlegg", "Selgerens opplysninger", [
        ("Opplyst arbeid", "Selger opplyser om fagmessig oppgradering av badet i 2018 og utskifting av vannlåsen på kjøkkenet i 2023. Opplysningene er vurdert i den integrerte rapporten."),
        ("Dokumentgrunnlag i eksempelet", "Vedtekter datert 14.05.2024, forretningsføreropplysninger fra 30.11.2026, ferdigattest fra 2009, leieavtale fra 2025 og tilstandsrapport fra november 2026. Opplysningene som brukes i sensorprøven er gjengitt i denne PDF-en."),
        ("Overtakelse og tilbehør", "Overtakelse avtales med kjøper og varsles til leietaker. To nøkler til oppgangen og tre til leiligheten følger med. Innredning og fastmonterte hvitevarer inngår."),
    ])
    assert prospectus.page == 12
    prospectus.canvas.save()
