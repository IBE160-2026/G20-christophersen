"""Build the independent, fictional sensor prospectus (ReportLab and Pillow)."""

from html import escape
from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "rognlysvingen-24b.pdf"
WIDTH, HEIGHT = A4
MARGIN = 54
CONTENT = WIDTH - 2 * MARGIN
INK = HexColor("#182525")
SOFT = HexColor("#47605e")
LINE = HexColor("#bac8c1")
PAPER = HexColor("#eef2ef")
GOLD = HexColor("#a55d24")
RED = HexColor("#9d392d")
BODY = ParagraphStyle("body", fontName="Helvetica", fontSize=11.4, leading=16.2, textColor=INK)
TECH = ParagraphStyle("technical", parent=BODY, fontSize=11.1, leading=15.5)
SMALL = ParagraphStyle("small", parent=BODY, fontSize=9.3, leading=12.8, textColor=SOFT)
TITLE = ParagraphStyle("title", fontName="Times-Roman", fontSize=34, leading=37, textColor=INK)
REPORT_TITLE = ParagraphStyle("report-title", fontName="Helvetica-Bold", fontSize=20, leading=25, textColor=INK)


def read_records(name):
    return [tuple(line.split("|")) for line in (ROOT / name).read_text().splitlines()
            if line.strip() and not line.startswith("#")]


class Prospectus:
    def __init__(self, output=OUT, name="Rognlysvingen 24B", assignment="RL-26118", report_pages=42):
        self.canvas = Canvas(str(output), pagesize=A4, invariant=1, pageCompression=1)
        self.canvas.setTitle(f"{name} | Fiktiv salgsoppgave")
        self.canvas.setAuthor("PAA / IBE160 - fiktivt sensorgrunnlag")
        self.canvas.setSubject("Fiktiv bolig, salgsdokumenter og integrert tilstandsrapport")
        self.page = 0
        self.y = HEIGHT - 60
        self.name = name
        self.assignment = assignment
        self.report_pages = report_pages

    def text(self, value, style=BODY, space=11):
        paragraph = Paragraph(escape(value), style)
        _, h = paragraph.wrap(CONTENT, HEIGHT)
        if self.y - h < 86:
            raise ValueError(f"Text overflows physical page {self.page + 1}: {value[:70]}")
        paragraph.drawOn(self.canvas, MARGIN, self.y - h)
        self.y -= h + space

    def line(self, value, size=10.5, bold=False, color=INK, space=19):
        self.canvas.setFillColor(color)
        self.canvas.setFont("Helvetica-Bold" if bold else "Helvetica", size)
        if self.y < 90:
            raise ValueError(f"Line overflows physical page {self.page + 1}: {value}")
        if self.canvas.stringWidth(value, "Helvetica-Bold" if bold else "Helvetica", size) > CONTENT:
            raise ValueError(f"Line too wide on page {self.page + 1}: {value}")
        self.canvas.drawString(MARGIN, self.y, value)
        self.y -= space

    def rule(self, gap=14):
        self.canvas.setStrokeColor(LINE)
        self.canvas.setLineWidth(.7)
        self.canvas.line(MARGIN, self.y, WIDTH - MARGIN, self.y)
        self.y -= gap

    def start(self, series, title):
        self.y = HEIGHT - 62
        self.line(series.upper(), 9.2, True, SOFT, 20)
        self.rule(22)
        self.text(title, TITLE, 25)

    def finish(self, report=None):
        self.page += 1
        self.canvas.setStrokeColor(LINE)
        self.canvas.line(MARGIN, 71, WIDTH - MARGIN, 71)
        self.canvas.setFillColor(SOFT)
        self.canvas.setFont("Helvetica", 8)
        if report is None:
            self.canvas.drawString(MARGIN, 54, f"{self.name} / Fiktiv salgsoppgave")
            self.canvas.drawRightString(WIDTH - MARGIN, 54, f"{self.page:02}")
        else:
            self.canvas.drawString(MARGIN, 56, f"Oppdragsnr.: {self.assignment}")
            self.canvas.drawString(MARGIN, 38, f"Side {report} av {self.report_pages}")
        self.canvas.showPage()
        self.y = HEIGHT - 60

    def photo(self, index, height, *, low_detail=False, detail=None):
        w, h = self.sheet.size
        col, row = index % 3, index // 3
        crop = self.sheet.crop((col*w//3, row*h//2, (col+1)*w//3, (row+1)*h//2))
        if detail is not None:
            crop = crop.crop(tuple(round(fraction * crop.size[axis % 2]) for axis, fraction in enumerate(detail)))
        crop = ImageOps.fit(crop, (int(CONTENT), int(height)))
        if low_detail:
            crop.thumbnail((112, 83))
            crop = ImageEnhance.Contrast(crop).enhance(.75)
        self.canvas.drawImage(ImageReader(crop), MARGIN, self.y - height, CONTENT, height)
        self.y -= height + 15

    def plan(self):
        x, y = MARGIN + 22, self.y - 265
        rooms = [
            (0, 94, 174, 145, "STUE", "24,1 m²"),
            (174, 145, 86, 94, "KJØKKEN", "8,7 m²"),
            (260, 115, 177, 124, "SOVEROM", "11,8 m²"),
            (260, 0, 177, 115, "SOVEROM", "9,9 m²"),
            (174, 0, 86, 145, "GANG", "7,6 m²"),
            (0, 0, 90, 94, "BAD", "5,3 m²"),
            (90, 0, 84, 94, "ENTRÉ", "2,6 m²"),
        ]
        self.canvas.setStrokeColor(SOFT)
        self.canvas.setLineWidth(1)
        for index, (left, bottom, w, h, label, area) in enumerate(rooms):
            self.canvas.setFillColor(PAPER if index % 2 else white)
            self.canvas.rect(x + left, y + bottom, w, h, stroke=1, fill=1)
            self.canvas.setFillColor(INK)
            self.canvas.setFont("Helvetica-Bold", 8.5)
            self.canvas.drawCentredString(x + left + w/2, y + bottom + h/2 + 3, label)
            self.canvas.setFont("Helvetica", 8.5)
            self.canvas.drawCentredString(x + left + w/2, y + bottom + h/2 - 10, area)
        self.canvas.setDash([4, 3])
        self.canvas.rect(x - 18, y + 103, 18, 104, stroke=1, fill=0)
        self.canvas.setDash([])
        self.y = y - 20
        self.text("Orienterende skisse. Balkong ligger til venstre for stuen. Kjellerboden ligger i en separat etasje.", SMALL)

    def ledger(self, rows, column_title="Post", value_title="Beløp"):
        self.y -= 12
        self.canvas.setFillColor(PAPER)
        self.canvas.rect(MARGIN, self.y - 7, CONTENT, 25, stroke=0, fill=1)
        self.canvas.setFillColor(INK)
        self.canvas.setFont("Helvetica-Bold", 10.5)
        self.canvas.drawString(MARGIN + 10, self.y + 2, column_title)
        self.canvas.drawRightString(WIDTH - MARGIN - 10, self.y + 2, value_title)
        self.y -= 23
        for label, amount in rows:
            self.canvas.setFillColor(INK)
            self.canvas.setFont("Helvetica", 10.4)
            self.canvas.drawString(MARGIN + 10, self.y, label)
            self.canvas.drawRightString(WIDTH - MARGIN - 10, self.y, amount)
            self.y -= 10
            self.rule(17)

    def report_header(self, title):
        self.y = HEIGHT - 61
        self.line("EIERSKIFTERAPPORT", 9, True, SOFT, 16)
        self.line("TILSTANDSRAPPORT", 9, True, SOFT, 14)
        self.rule(27)
        self.text(title, REPORT_TITLE, 22)

    def brochure(self):
        self.start("Fiktiv salgsoppgave / Østensjø, Oslo", "Rognlysvingen 24B")
        self.line("3 rom  /  70 m² BRA-i  /  Borettslag", 13, True, space=25)
        self.text("Andre etasje med overdekket balkong. KI-generert foto.", SMALL)
        self.y = 624
        self.photo(0, 540)
        self.finish()

        self.start("Salgsprospekt", "Innhold")
        self.ledger([
            ("Bolig, nøkkeltall og bilder", "3-10"),
            ("Kostnader, utleie og øvrige opplysninger", "11-24"),
            ("Integrert rapport med befaring og målepunkter", "25-66"),
            ("Vedtekter, selgeropplysninger og protokoller", "67-76"),
            ("Sammendrag av regnskap 2016-2025", "77-86"),
            ("Registreringer fra vedlikehold", "87-98"),
            ("Fotoarkiv med lav oppløsning", "99-100"),
        ], value_title="Fysisk PDF-side")
        self.text("Bolig, salgsdokumenter og befaring er fiktive. Fotografiene er KI-genererte illustrasjoner. Rapporten har egen trykt nummerering fra 1 til 42. Andre deler følger PDF-siden.", SMALL)
        self.finish()

        self.start("Boligopplysninger", "Nøkkeltall")
        for fact in ["Adresse: Rognlysvingen 24B, 0694 Oslo", "Kommune: Oslo", "Bydel: Østensjø",
                     "Eierform: borettslag", "Boligtype: Leilighet", "BRA-i: 70 m2", "Antall rom: 3",
                     "Byggeår: 1967", "Prisantydning: 3 550 000 kr", "Fellesgjeld: 240 000 kr"]:
            self.line(fact, 12, False, INK, 27)
        self.rule()
        self.text("Leiligheten ligger i andre etasje. Kjellerbod og balkong ligger utenfor det internt målte arealet. Salgseksempelet er satt opp med tall fra november 2026.", BODY)
        self.text("Borettslag: Rognlyst borettslag (fiktivt). Andelen har adgang fra den indre gangveien ved tunet.", SMALL)
        self.finish()

        photos = {4: (0, "Fasaden mot tunet"), 5: (1, "Stue mot sørvest"),
                  6: (2, "Kjøkkenbenk og oppvaskplass"), 8: (3, "Baderom med dusjsone")}
        for number, (title, *paragraphs) in enumerate(read_records("prospekt.txt"), start=4):
            assert number == self.page + 1
            series = "Bolig og nærområde" if number <= 10 else "Salgsopplysninger"
            self.start(series, title)
            if number in photos:
                idx, caption = photos[number]
                self.photo(idx, 345)
                self.text(caption + " / Fiktiv fotoillustrasjon", SMALL)
            for paragraph in paragraphs:
                self.text(paragraph)
            if number == 9:
                self.plan()
            elif number == 10:
                self.ledger([("BRA-i: internt bruksareal", "70 m²"), ("BRA-e: ekstern bod", "6 m²"),
                             ("BRA: samlet bruksareal", "76 m²"), ("TBA: åpen balkong", "7 m²")], "Areal", "Oppmålt")
            elif number == 11:
                self.rule()
                for item in ["Prisantydning: 3 550 000 kr", "Fellesgjeld: 240 000 kr", "Omkostninger: 1 090 kr",
                             "Totalpris: 3 791 090 kr"]:
                    self.line(item, size=12, space=27)
                self.rule()
                self.line("Omkostninger:", bold=True)
                for item in ["kr 545,- (Overføring av borettslagsandel)", "kr 545,- (Tinglysing av ett pantedokument)",
                             "kr 1 090,- (Omkostninger totalt)"]:
                    self.line(item)
            elif number == 12:
                self.rule()
                self.line("Felleskostnader: 5 440 kr per måned i 2026", 12, True, space=26)
                self.line("Betaling av fellesgjeld: 1 440 kr per måned i 2026", 11.5, space=24)
                self.text("Betalingen på fellesgjelden inngår i de oppgitte felleskostnadene. Bredbånd og forvaltning betales samlet. Forbruk i leiligheten må vurderes separat.", SMALL)
            elif number == 13:
                self.ledger([("Bad og sluk", "36"), ("Lufting i oppholdsrom", "48"),
                             ("Balkongrekkverk", "50"), ("Loftsluke", "62")], "Se rapportens detaljside", "Fysisk side")
            elif number == 19:
                self.ledger([("Lånetype", "Felles annuitetslån"), ("Nominell rente per november 2026", "3,90 % flytende"),
                             ("Siste planlagte termin", "Desember 2046"), ("Refinansiering", "Ingen vedtatt endring"),
                             ("Beløpenes tidsgrunnlag", "Kalenderår 2026")], "Forutsetning", "Opplysning")
            self.finish()
        assert self.page == 24

    def technical_report(self):
        self.report_header("Rognlysvingen 24B")
        self.text("Tilstandsvurdering ved eierskifte", REPORT_TITLE)
        self.line("Adresse: Rognlysvingen 24B, 0694 Oslo")
        self.line("Befaringsdato: 06.11.2026")
        self.line("Rapportdato: 10.11.2026")
        self.text("Rognlyst Takst er et fiktivt takstforetak. Vurderingene er skrevet til denne demonstrasjonen. Rapporten beskriver synlig tilstand og dokumentasjon som kunne undersøkes i det oppdiktede eksempelet.", TECH)
        self.text("Befaringen forutsetter tilgjengelige rom og enkle, ikke-destruktive undersøkelser. Skjulte lag, utilgjengelige fellesanlegg og tekniske forhold som krever fagmålinger er avgrenset i de aktuelle registreringene.", TECH)
        self.ledger([("Bygning", "Boligblokk i tegl og betong"), ("Vær ved befaring", "Overskyet, 7 °C"),
                     ("Rapportnummer", self.assignment), ("Omfang", "Leilighet og tilgjengelige fellesdeler")], "Befaringsgrunnlag", "Opplysninger")
        self.finish(1)

        rows = read_records("takst.txt")
        checks = read_records("maalinger.txt")
        assert len(rows) == len(checks) == 20
        for index, ((name, grade, description, observation, risk, action), check) in enumerate(zip(rows, checks), 1):
            tone = RED if grade == "3" else GOLD if grade == "2" else SOFT
            self.report_header(f"{index:02}. {name}")
            self.line("BYGNINGSBESKRIVELSE", 9.2, True, SOFT)
            self.text(description, TECH, 22)
            if grade in ("2", "3"):
                meaning = "Store" if grade == "3" else "Vesentlige"
                self.line(f"{name} TG{grade} - {meaning} avvik", 11.8, True, tone, 24)
            else:
                self.line("TG1 - Mindre eller normal bruksslitasje" if grade == "1" else "TGIU - Ikke undersøkt", 11.8, True, tone, 24)
            self.line("OBSERVASJON", 9.2, True, SOFT)
            self.text(observation, TECH, 18)
            self.line("KONSEKVENS", 9.2, True, SOFT)
            self.text(risk, TECH, 19)
            self.line("ANBEFALT TILTAK", 9.2, True, SOFT)
            self.text(action, TECH)
            if grade == "3":
                self.line("SJABLONGMESSIG KOSTNADSANSLAG", 9.2, True, SOFT)
                self.text("180 000–280 000 kr inkl. mva. for fagmessig utbedring av badet. Eventuelle følgeskader utenfor badet inngår ikke. Anslaget må avklares etter åpning.", TECH)
            self.finish(index * 2)

            where, setup, note, limits = check
            self.report_header(f"{name} / kontrollnotat")
            self.line("PLASSERING", 9.2, True, SOFT)
            self.text(where, TECH)
            self.line("KONTROLLMETODE", 9.2, True, SOFT)
            self.text(setup, TECH)
            self.line("NOTAT FRA BEFARING", 9.2, True, SOFT)
            self.text(note, TECH)
            self.line("AVGRENSNING", 9.2, True, SOFT)
            self.text(limits, TECH)
            self.rule()
            self.text(f"Kontrollnotatet hører til bygningsdel {index:02}. Vurderingen og anbefalt tiltak står på forrige trykte side.", SMALL)
            self.finish(index * 2 + 1)

        self.report_header("Videre undersøkelser")
        self.text("Sluket og fallretningen på badet bør avklares med egen undersøkelse før valg av tiltak. Styret bør få dokumentert rekkverksgeometri, tilført luft og tilstand i felles kanalstrekk. Kjøkkenets tilgjengelige stengepunkt bør undersøkes når vann stenges felles.", TECH)
        self.text("Bod og loft ble observert ved forholdene på befaringsdagen. Ettersyn etter kraftig regn eller en lengre kuldeperiode kan gi mer informasjon. De uklare bildene i salgsoppgavens vedleggsdel inngår ikke i den målte tilstandsvurderingen.", TECH)
        self.text("Avgrensning: Denne rapporten er skrevet for en oppdiktet bolig. Den kan ikke brukes som teknisk vurdering av et faktisk bygg.", SMALL)
        self.finish(42)
        assert self.page == 66

    def appendices(self):
        for series, title, *paragraphs in read_records("vedlegg.txt"):
            self.start(series, title)
            for paragraph in paragraphs:
                self.text(paragraph)
            if title == "Eksempel på budskjema":
                self.ledger([("Pris", "Ikke utfylt"), ("Overtakelse", "Ikke utfylt"),
                             ("Vilkår", "Ikke utfylt"), ("Kontaktperson", "Ikke utfylt")], "Eksempelfelt", "Registrering")
            elif title == "Oppgjørsopplysninger":
                self.ledger([("Registrering", "Ved oppgjør"), ("Avregning av fellesutgifter", "Avtalt dato"),
                             ("Felleslån", "Følger andelen")], value_title="Tidspunkt")
            self.finish()
        for year, title, note in read_records("arkiv.txt"):
            delta = int(year) - 2016
            self.start("Regnskapsvedlegg / hele laget", f"Sammendrag {year}")
            self.text(f"{title}. {note}")
            self.text("Dette utdraget gjelder hele det fiktive borettslaget. Beløpene i tabellen gjelder ikke den enkelte boligen.", SMALL)
            house = 2_080_000 + 44_000 * delta
            operating = [181_000 + 6600*delta, 112_000 + 3800*delta, 216_000 + 1800*delta,
                         138_000 + 9500*delta, 77_000 + 1800*delta, 184_000 + 6500*delta, 211_000 + 27000*(delta % 3)]
            labels = ["Forretningsførsel", "Renhold", "Kommunale leveranser", "Bygningsforsikring",
                      "Kabel og samband", "Energi for fellesanlegg", "Ordinært vedlikehold"]
            interest = (340_000 + 13_500*delta if delta < 6 else 390_000 + 36_000*(delta - 5))
            principal = 246_000 - 7200*delta
            rows = [("Samlede inntekter", house), *zip(labels, operating),
                    ("Betalte renter", interest), ("Betalte avdrag", principal),
                    ("Netto etter lånebetaling", house - sum(operating) - interest - principal)]
            self.ledger([(label, f"{amount:,}".replace(",", " ") + " kr") for label, amount in rows])
            self.finish()
        for date, title, event, followup in read_records("vedlikehold.txt"):
            self.start("Fiktivt driftsarkiv", title)
            self.line(date)
            self.rule()
            self.line("HENDELSE", 9, True, SOFT)
            self.text(event)
            self.line("OPPFØLGING", 9, True, SOFT)
            self.text(followup)
            self.text("Registreringen er en driftsopplysning fra det fiktive styrearkivet. Den må leses sammen med befaringen når den gjelder samme bygningsdel.", SMALL)
            self.finish()
        for index, place, detail in [(4, "Fra balkongen", None), (3, "Ved sluket", (.39, .75, .72, 1))]:
            self.start("Illustrasjonsvedlegg / lav oppløsning", place)
            self.photo(index, 356, low_detail=True, detail=detail)
            self.text("Fiktiv fotokopi med bevisst lav oppløsning. Detaljer og materialoverganger kan være vanskelige å skille.", TECH)
            self.text("Se rapportens tekst og målenotater for beskrivelsen av forholdet.", SMALL)
            self.finish()

    def build(self):
        self.sheet = Image.open(ROOT / "illustrasjoner.jpg").convert("RGB")
        self.brochure()
        self.technical_report()
        self.appendices()
        assert self.page == 100
        self.canvas.save()


if __name__ == "__main__":
    Prospectus().build()
    print(OUT)
