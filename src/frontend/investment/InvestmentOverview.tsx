import { useEffect, useRef, useState } from 'react'
import type { Dispatch, RefObject } from 'react'
import Big from 'big.js'
import type { SessionAction, SessionState } from '../state/session.ts'
import type { ListingClient } from '../analysis/listing-client.ts'
import type { ImportClient } from '../analysis/import-client.ts'
import type { ScenarioControls } from '../../domain/financial-scenario.ts'
import type { RentState } from './useRentEstimate.ts'
import { rentalTypeLabel } from './rental-type-label.ts'
import { RentEstimatePanel } from './RentEstimatePanel.tsx'
import { withScenarioRent, monthlyScenarioRent, withScenarioOperatingCosts } from './rent-scenario.ts'
import { parseFinancialDecimal } from '../../domain/validation.ts'
import { useFinancialScenario } from './useFinancialScenario.ts'
import { selectScenarioBasis } from '../state/scenario.ts'
import { selectResult } from '../state/result.ts'
import { sourceTarget } from '../pdf/source-page.ts'
import { currentFinding, currentTg3Findings } from '../state/report.ts'
import { validateTg3Resolution } from '../../domain/tg3-resolution.ts'
import { propertyIdentityStatus } from '../../domain/document-import.ts'
import { assessScenario } from './scenario-screening.ts'
import { isFinancialConfirmed } from '../state/session.ts'
import { AssumptionsForm } from './AssumptionsForm.tsx'
import { selectProperty } from './property.ts'
import { PropertyImage } from './PropertyImage.tsx'
import { ScenarioFinancing } from './ScenarioFinancing.tsx'
import { ScenarioChart } from './ScenarioChart.tsx'
import { EconomyAnalysisControl } from './EconomyAnalysisControl.tsx'
import { DocumentEconomy } from './DocumentEconomy.tsx'
import { ImportProgress } from './ImportProgress.tsx'
import { RiskOverview, RiskDetails } from './RiskOverview.tsx'
import { selectPropertyRisks } from './property-risk.ts'
import type { RiskSource } from './property-risk.ts'
import { PdfViewer } from '../pdf/PdfViewer.tsx'
import { formatFinancialDecimal } from '../../presentation/finance.ts'
const Decimal = Big(); Decimal.strict = true
const number = (value: string | null, decimals = 0) => value === null ? '—' : formatFinancialDecimal(new Decimal(value).toFixed(decimals, Decimal.roundHalfUp))

export interface ScreeningDraft { L: string | null; D: string | null; J: string | null; year: string | null; minimumYield: string }

export function InvestmentOverview({ rent, session, dispatch, importClient, onOpen, overviewRef, controls, onControls, rentOverride = null, onScenarioRent, operatingOverride = null, onScenarioOperating, minimumYield = '6', onMinimumYield }: {
  rent: RentState & { retry: () => void }; session: SessionState; dispatch: Dispatch<SessionAction>; importClient: ImportClient; listingClient: ListingClient
  onOpen: (section?: 'basis' | 'report' | 'result', scenario?: ScreeningDraft) => void; overviewRef: RefObject<HTMLButtonElement | null>
  controls: ScenarioControls; onControls: (controls: ScenarioControls) => void
  rentOverride?: string | null; onScenarioRent?: (monthly: string) => void
  operatingOverride?: string | null; onScenarioOperating?: (monthly: string) => void
  minimumYield?: string; onMinimumYield?: (value: string) => void
}) {
  const property = selectProperty(session), slot = session.prospectus.prospectus
  const risks = selectPropertyRisks(session)
  const originalBasis = selectScenarioBasis(session, rent.result)
  const publishedRent = rent.result?.published.references.find(item => item.reference.id === rent.result?.published.selectedReferenceId)?.reference
  const documentedCosts = originalBasis.D ?? originalBasis.preliminaryOperatingSubtotal ?? null
  const automaticPartialCosts = operatingOverride === null && originalBasis.D === null && documentedCosts !== null
  const operatingMonthly = operatingOverride ?? (documentedCosts === null ? '' : new Decimal(documentedCosts).div('12').toFixed())
  const rentBasis = withScenarioRent(originalBasis, rentOverride, publishedRent)
  const basis = automaticPartialCosts ? { ...rentBasis, D: documentedCosts, provenance: { ...rentBasis.provenance, D: 'Dokumentert delsum · foreløpig drift, øvrige kostnader kan mangle' } } : withScenarioOperatingCosts(rentBasis, operatingOverride)
  const parsedOperating = parseFinancialDecimal(operatingMonthly)
  const operatingInvalid = operatingOverride !== null && (parsedOperating === null || new Decimal(parsedOperating).lt('0'))
  const { scenario, pending } = useFinancialScenario(basis, controls)
  const visiblePriceProvenance = property.outcome && !session.listing.manualFields.includes('P')
    && session.sources.P.description.startsWith(`Salgsoppgave ${property.outcome.documentName}, SHA-256 ${property.outcome.reportHash}.`)
    ? basis.provenance.P.replace(`, SHA-256 ${property.outcome.reportHash}`, '') : basis.provenance.P
  const staleProperty = slot.status !== 'idle' && !property.outcome
  const selectedResult = selectResult(session)
  const pendingReport = session.prospectus.report.status !== 'idle' && session.prospectus.report.status !== 'imported'
  const result = staleProperty || pendingReport ? { status: 'not-calculated' as const } : selectedResult
  const outcome = staleProperty || pendingReport ? null : session.report.outcome
  const extraction = outcome?.status === 'completed' ? outcome : outcome?.partialResult
  const candidates = [...(extraction?.findings ?? []), ...(extraction?.uncertainCandidates ?? [])]
  const findings = candidates.filter(item => !session.report.findingControls.find(c => c.findingId === item.findingId)?.rejection)
  const tg3 = findings.filter(item => currentFinding(session.report, item.findingId)?.grade === 'TG3').length
  const uncertain = findings.filter(item => item.kind === 'uncertain' || !currentFinding(session.report, item.findingId)).length
  const tg2 = findings.filter(item => currentFinding(session.report, item.findingId)?.grade === 'TG2').length
  const summaries = [...risks.documented, ...risks.possible].filter(item => item.domain === 'technical' && item.evidenceKind === 'summary')
  const summaryTg3 = summaries.filter(item => item.grade === 'TG3').length, summaryTg2 = summaries.filter(item => item.grade === 'TG2').length
  const visualDetails = [...risks.documented, ...risks.possible].filter(item => item.domain === 'technical' && item.evidenceKind === 'detail' && item.sourceQuality === 'local-visual')
  const visualTg3 = visualDetails.filter(item => item.grade === 'TG3').length, visualTg2 = visualDetails.filter(item => item.grade === 'TG2').length
  const activeImport = session.prospectus.report.outcome ?? property.outcome
  const coverage = activeImport?.coverage.technical.status
  const reportComplete = !staleProperty && !pendingReport && session.report.status === 'completed' && coverage === 'complete' && session.report.documentImportGate?.coverageComplete === true
  const identity = property.outcome ? propertyIdentityStatus(property.outcome, session.prospectus.report.outcome) : null
  const separateNeedsCheck = session.prospectus.report.outcome !== null && identity !== 'match' && !session.prospectus.identityChecked
  const unresolved = currentTg3Findings(session.report).filter(item => !validateTg3Resolution(item.current, item.resolution).applicable)
  const reportIssues = [
    coverage === 'missing' ? 'Tilstandsrapporten mangler.' : !reportComplete ? 'Tilstandsrapporten er ufullstendig eller ikke ferdig lest.' : null,
    identity === 'conflict' || separateNeedsCheck ? 'Kontroller at rapporten gjelder denne boligen.' : null,
    uncertain > 0 ? 'Noen rapportfunn er usikre.' : null,
    ...unresolved.map(item => `Uavklart TG3: ${item.current.description}`),
    (summaryTg3 > 0 || visualTg3 > 0) && tg3 === 0 ? 'En kilde omtaler TG3 som ikke er avklart i rapportuttrekket.' : null,
  ].filter(issue => issue !== null)
  const liveAssessment = property.outcome ? assessScenario(scenario, minimumYield, pending, automaticPartialCosts, reportIssues) : null
  const controlDraft = { L: basis.L, D: automaticPartialCosts ? null : basis.D, J: scenario.J, year: basis.year, minimumYield }
  const openBasis = () => onOpen('basis', controlDraft)
  const reportStatus = staleProperty ? 'Gjeldende dokumentgrunnlag mangler'
    : pendingReport ? 'Ny rapport er ikke ferdig importert'
      : coverage === 'missing' || session.report.status === 'missing' ? 'Rapport mangler'
        : coverage === 'unreadable' ? 'Rapporten har uleste sider'
          : reportComplete ? 'Rapportuttrekk fullført' : 'Rapportgrunnlag ufullstendig'
  const fileInput = useRef<HTMLInputElement>(null), dialog = useRef<HTMLDialogElement>(null)
  const [detail, setDetail] = useState<'risk' | 'sources' | 'assumptions' | null>(null)
  const [sourceIssue, setSourceIssue] = useState<string | null>(null)
  const [sourceRegion, setSourceRegion] = useState<{ pdfPage: number; region: NonNullable<RiskSource['region']> } | null>(null)
  const [sourcePage, setSourcePage] = useState<number | null>(null)
  const [sourceRole, setSourceRole] = useState<'prospectus' | 'report'>('prospectus')
  const [zoom, setZoom] = useState(1)
  const original = detail === null ? null : sourceRole === 'prospectus' ? property.selected : session.report.selected
  useEffect(() => {
    if (detail) dialog.current?.showModal()
    else dialog.current?.close()
  }, [detail])
  const show = (kind: 'risk' | 'sources' | 'assumptions') => { setSourceRegion(null); setSourcePage(null); setSourceIssue(null); setZoom(1); setDetail(kind) }
  const showOriginal = (page: number, role: 'prospectus' | 'report' = 'prospectus') => { setSourceRegion(null); setSourceIssue(null); setSourceRole(role); setSourcePage(page); setZoom(1); setDetail('sources') }
  const upload = () => fileInput.current?.click()
  const busy = slot.status === 'loading' || slot.status === 'selecting'
  const reportSlot = session.prospectus.report
  const showRiskSource = (source: RiskSource) => {
    const role = property.selected?.hash === source.documentHash && property.selected.file.name.trim() === source.documentName ? 'prospectus' : 'report'
    const selected = role === 'prospectus' ? property.selected : session.report.selected
    const target = sourceTarget({ ...source, reportHash: source.documentHash }, { hash: selected?.hash ?? '', documentName: selected?.file.name.trim() ?? '' })
    setSourceRegion(source.method === 'local-vision' && source.region && target.page !== null ? { pdfPage: target.page, region: source.region } : null)
    setSourceRole(role); setSourcePage(target.page); setSourceIssue(target.issue); setZoom(1); setDetail('sources')
  }
  return <>
    <a className="skip-link" href="#investment-title">Hopp til arbeidsinnhold</a>
    <header className="investment-header"><button className="brand quiet-button" ref={overviewRef} type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'auto' })}><span className="brand-mark">PAA<span>↗</span></span><span>Property Acquisition Agent</span></button>
      <nav className="investment-nav" aria-label="Investeringsoversikt"><a href="#investment">Investering</a><button type="button" onClick={() => show('risk')}>Eiendommen</button><button type="button" onClick={() => show('sources')}>Dokumentasjon</button></nav>
      <div><span className="mode-label">{property.outcome ? property.outcome.economy.analysis?.provenance === 'saved-same-document' ? 'Lagret analyse · samme dokument' : property.outcome.economy.analysis?.provenance === 'live-document' ? 'KI-analyse · dette dokumentet' : 'Offline · lokalt dokumentuttrekk' : session.report.mode === 'demo' ? 'Demo · lagret KI-uttrekk' : 'Live · operatørstyrt analyse'}</span><button type="button" className="primary-action" onClick={upload}>{property.outcome ? 'Bytt salgsoppgave ↗' : 'Last opp salgsoppgave ↗'}</button></div>
    </header>
    <main className="investment-main">
      {liveAssessment && <section className="assessment-strip" aria-labelledby="assessment-heading">
        <div className="assessment-copy">
          <span className="eyebrow">FORELØPIG FØRSTEVURDERING</span>
          <h2 id="assessment-heading" aria-live="polite">{liveAssessment.recommendation}</h2>
          {liveAssessment.reasons.length > 0 && <ul className="assessment-reasons">{liveAssessment.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
          <p data-testid="scenario-screening-finance">{liveAssessment.financeMessage}</p>
          <p className="metric-caption">Oppdateres når du justerer scenarioet. Gjelder om boligen bør undersøkes videre.</p>
        </div>
        <div className="risk-summary">
          <label className="assessment-minimum" htmlFor="scenario-minimum-yield">Minste avkastning etter drift
            <span><input id="scenario-minimum-yield" inputMode="decimal" value={minimumYield} onChange={event => onMinimumYield?.(event.target.value)} /> %</span>
          </label>
          <span>{reportStatus}</span>
          {extraction && <span>{tg3} TG3 · {tg2} TG2 i rapportuttrekket</span>}
          {summaryTg3 + summaryTg2 > 0 && <span>{summaryTg3} TG3 · {summaryTg2} TG2 fra sammendrag</span>}
          {visualTg3 + visualTg2 > 0 && <span>{visualTg3} TG3 · {visualTg2} TG2 fra lokal bildeanalyse</span>}
          <div className="assessment-links">
            {reportIssues.length > 0 && <button type="button" className="quiet-button" onClick={() => show('risk')}>Se risiko og mangler ↗</button>}
            {result.status !== 'not-calculated' && <button type="button" className="quiet-button" onClick={() => onOpen('result', controlDraft)}>{result.status === 'historical' ? 'Se tidligere kontrollert vurdering' : `Kontrollert vurdering: ${result.snapshot.assessment.recommendation}`} ↗</button>}
            <button type="button" className="quiet-button" onClick={openBasis}>Kontroller grunnlaget for screening ↗</button>
          </div>
        </div>
      </section>}
      <section className="hero" aria-labelledby="investment-title"><div className="hero-copy"><p className="eyebrow">EIENDOM / INVESTERING</p><h1 id="investment-title" className="hero-title" tabIndex={-1}>{rent.result?.property.address?.value ?? property.title}</h1>
        <p className="hero-intro">{property.outcome ? property.outcome.documentName : 'Fra salgsoppgave til et tydelig investeringsgrunnlag.'}</p>
        <div className="property-facts"><span>{property.ownership}</span><span>{rent.result?.property.area ? `${rent.result.property.area.value} m² ${rent.result.property.area.basis}` : 'Areal ikke oppgitt'}</span><span>{rentalTypeLabel(rent.result?.property.propertyType ?? null)}</span><span>{rent.result?.property.rooms ? `${rent.result.property.rooms.value} rom` : 'Romantall ukjent'}</span></div>
        <div className="property-prices"><div><span>Prisantydning</span><strong>{number(property.price)}{property.price !== null && <small> kr</small>}</strong><p>{property.price !== null ? `${property.priceOrigin} · ubekreftet` : property.priceStatus}</p></div></div>
        <div className="hero-upload"><label htmlFor="import-file-prospectus">{property.outcome ? 'Velg ny salgsoppgave (PDF)' : 'Velg salgsoppgave (PDF)'}</label><input id="import-file-prospectus" ref={fileInput} type="file" accept="application/pdf,.pdf" onChange={e => { const file = e.currentTarget.files?.[0] ?? null; e.currentTarget.value = ''; if (!file) return; setDetail(null); void importClient.select(file, session.prospectus, 'prospectus', true) }} />
          <p className="metric-caption">PDF · maks. 200 sider / 50 MiB</p>
          <ImportProgress slot={slot} />
          {slot.status === 'failed' && slot.selected && <button type="button" className="quiet-button" onClick={() => { void importClient.select(slot.selected!.file, session.prospectus, 'prospectus', true) }}>Prøv dokumentimporten på nytt ↺</button>}
          {slot.status !== 'idle' && !busy && <button type="button" className="quiet-button" onClick={() => { importClient.abort(); dispatch({ type: 'new-analysis' }); setDetail(null); window.scrollTo(0, 0) }}>Start ny analyse</button>}
          {property.outcome && <a href="#document-economy-title" onClick={() => document.getElementById('document-economy-title')?.closest('details')?.setAttribute('open', '')}>Se dokumentets økonomifelt og kilder ↓</a>}
          {busy && <button className="quiet-button" type="button" onClick={() => { importClient.abort(); dispatch({ type: 'import-abandon' }) }}>Avbryt dokumentimport</button>}
        </div></div><div className="hero-visual"><PropertyImage selected={property.selected} onOpen={page => showOriginal(page)} /></div></section>
      <section id="investment" aria-labelledby="investment-heading"><div className="investment-section-heading"><div><p className="eyebrow">ØKONOMI</p><h2 id="investment-heading">Inntekt, kostnader og avkastning.</h2></div><p>Scenario · {basis.year ?? 'år ukjent'} · før skatt<br /><button type="button" className="quiet-button" onClick={() => show('assumptions')}>Juster leie og drift ↗</button></p></div>
        {(basis.provenance.L.startsWith('Fiktiv') || basis.provenance.D.startsWith('Fiktiv')) && <p className="demo-scenario-note">
          Eksempeldata for denne PDF-en: {[
            basis.provenance.L.startsWith('Fiktiv') ? '21 000 kr/mnd i leie' : null,
            basis.provenance.D.startsWith('Fiktiv') ? '4 000 kr/mnd i drift' : null,
          ].filter(Boolean).join(' og ')}. Du kan endre beløpene nedenfor.
        </p>}
        <div className="purchase-basis" aria-label="Kjøpsgrunnlag">
          <div><span>Totalt kapitalbehov</span><strong data-testid="scenario-capital">{number(scenario.capitalRequired)}{scenario.capitalRequired !== null && ' kr'}</strong><small>Pris, omkostninger og eventuell fellesgjeld</small></div>
          <div><span>Pris inkl. fellesgjeld</span><strong>{number(basis.P)}{basis.P !== null && ' kr'}</strong><small>Yieldgrunnlag · uten kjøpsomkostninger</small></div>
          <div><span>Kjente årlige kostnader</span><strong>{number(basis.preliminaryOperatingSubtotal ?? null)}{basis.preliminaryOperatingSubtotal != null && ' kr'}</strong><small>Delsum · full drift må vurderes</small></div>
        </div>
        <div className="investment-kpis" aria-busy={pending} aria-label="Scenarioets økonomiske nøkkeltall">
          <article><h3>Bruttoyield</h3><p className="metric-number" data-testid="scenario-gross">{number(scenario.grossYield, 2)} <small className="metric-unit">{scenario.grossYield !== null ? '%' : ''}</small></p><p className="metric-caption">Årlig leie / pris inkl. fellesgjeld</p></article>
          <article><h3>Avkastning etter drift</h3><p className="metric-number" data-testid="scenario-net">{number(scenario.netYield, 2)} <small className="metric-unit">{scenario.netYield !== null ? '%' : ''}</small></p><p className="metric-caption">{scenario.netYield === null ? basis.P === null ? 'prisgrunnlag mangler' : basis.L === null ? 'oppgi leie nedenfor' : 'oppgi samlet drift nedenfor' : automaticPartialCosts ? 'Foreløpig · kun dokumentert delsum · før finansiering og skatt' : operatingOverride !== null ? 'Egen totalforutsetning · før finansiering og skatt' : 'Registrert drift · før finansiering og skatt'}</p></article>
          <article><h3>Månedlig kontantstrøm</h3><p className={`metric-number${scenario.monthlyCashFlow?.startsWith('-') ? ' negative' : ''}`} data-testid="scenario-cash">{number(scenario.monthlyCashFlow)} <small className="metric-unit">{scenario.monthlyCashFlow !== null ? 'kr' : ''}</small></p><p className="metric-caption">{scenario.cashFlow === null ? basis.L === null ? 'Oppgi leie nedenfor' : basis.D === null ? 'Oppgi samlet drift nedenfor' : 'Kontroller kjøpsgrunnlag og finansiering nedenfor' : <>{automaticPartialCosts ? 'Foreløpig · kun dokumentert delsum · etter renter og avdrag · før skatt' : operatingOverride !== null ? 'Egen totalforutsetning · etter renter og avdrag · før skatt' : 'Registrert drift · etter renter og avdrag · før skatt'}<br /><span data-testid="scenario-cash-annual">{number(scenario.cashFlow)} kr/år · annualisert nivå</span></>}</p></article>
        </div>
        {scenario.monthlyCashFlow?.startsWith('-') && <p className="scenario-alert" role="status">Negativ kontantstrøm: Du må dekke {number(new Decimal(scenario.monthlyCashFlow).abs().toFixed())} kr per måned med disse forutsetningene.</p>}
        {basis.preliminaryCostAssumption && <p className="economy-critical-note" role="note" data-testid="scenario-cost-assumption">{basis.preliminaryCostAssumption}</p>}
        <div className="economy-controls"><div className="income-operating-controls">
          <RentEstimatePanel rent={rent} session={session} basis={basis} scenarioMonthly={monthlyScenarioRent(originalBasis, rentOverride)} scenarioEdited={rentOverride !== null} onScenarioRent={onScenarioRent} onSource={showRiskSource} />
          <div className="operating-assumption" role="group" aria-labelledby="operating-assumption-title">
            <p className="eyebrow">DINE FORUTSETNINGER</p><h3 id="operating-assumption-title">Driftskostnader</h3>
            <label htmlFor="scenario-operating-monthly">Samlet eierbetalt drift per måned (kr)</label>
            <input id="scenario-operating-monthly" inputMode="decimal" value={operatingMonthly} placeholder="Oppgi samlet månedsbeløp" aria-invalid={operatingInvalid} aria-describedby="scenario-operating-help scenario-operating-status" onChange={e => onScenarioOperating?.(e.target.value)} />
            <p id="scenario-operating-help" className="metric-caption">Samlet drift uten renter og avdrag. Ditt beløp erstatter dokumentets delsum.</p>
            <p id="scenario-operating-status" className={operatingInvalid ? 'field-issue' : 'metric-caption'}>{operatingInvalid ? 'Oppgi et gyldig beløp fra 0. Blank drift er ukjent.' : basis.D !== null ? `${number(basis.D)} kr/år · ${operatingOverride !== null ? 'egen totalforutsetning' : automaticPartialCosts ? `dokumentert delsum · kostnadsår ${originalBasis.preliminaryCostYear ?? 'ukjent'} · øvrig drift kan mangle` : 'registrert økonomigrunnlag'}` : 'Full drift mangler. Oppgi din egen totalforutsetning for å beregne avkastning etter drift og kontantstrøm.'}</p>
            {basis.preliminaryOperatingSubtotal != null && <p className="metric-caption">Dokumentets kjente delsum: {number(new Decimal(basis.preliminaryOperatingSubtotal).div('12').toFixed())} kr/mnd. Øvrig drift må vurderes.</p>}
            {basis.D !== null && basis.preliminaryOperatingSubtotal != null && new Decimal(basis.D).lt(basis.preliminaryOperatingSubtotal) && <p className="field-issue" role="status">Valgt totaldrift er lavere enn dokumentets kjente delsum. Kontroller beløp og inkludering.</p>}
          </div>
        </div><ScenarioFinancing key={`${session.prospectus.generation}:${property.selected?.hash ?? session.listing.generation}`} basis={basis} scenario={scenario} controls={controls} onChange={onControls} /></div>
        {property.outcome && <DocumentEconomy outcome={property.outcome} onSource={page => showOriginal(page)} />}
        <details className="scenario-graph"><summary>Utforsk kontantstrøm, lån og rente</summary><div className="graph-panel"><ScenarioChart scenario={scenario} pending={pending} />{pending && <p role="status" className="metric-caption">Beregner finansieringsscenario …</p>}</div></details>
        <details className="scenario-basis"><summary>Beregningsgrunnlag og forbehold</summary>
          {scenario.noi !== null && <p data-testid="scenario-operating-formula">Årlig leie {number(basis.L)} kr − valgt årsdrift {number(basis.D)} kr = {number(scenario.noi)} kr/år før finansiering og skatt{scenario.netYield !== null && <>. Avkastning etter drift: {number(scenario.noi)} / {number(basis.P)} × 100 = {number(scenario.netYield, 2)} %</>}. {automaticPartialCosts ? 'Foreløpig: kun dokumentert delsum, øvrig drift kan mangle.' : operatingOverride !== null ? 'Samlet drift er din egen totalforutsetning.' : 'Bruker registrert driftsgrunnlag.'}</p>}
          {scenario.preliminaryNoi !== null && <><p data-testid="scenario-preliminary-formula">Dokumentets delsum som referanse: ({number(basis.L)} kr årsleie − {number(basis.preliminaryOperatingSubtotal ?? null)} kr {'kjent årsdrift'}){scenario.preliminaryNetYield !== null && <> / {number(basis.P)} kr × 100 = {number(scenario.preliminaryNetYield, 2)} %</>}. Overskudd etter dokumentets delsum: {number(scenario.preliminaryNoi)} kr/år.</p><p>Prisgrunnlag: {visiblePriceProvenance}. Kostnadsår: {basis.preliminaryCostYear ?? 'ukjent'}. Leie: {basis.provenance.L}. Ingen prisjustering.</p></>}
          <p>Totalt kapitalbehov = kontantbehov + fellesgjeld. Egenkapital + privat lån + fellesgjeld = totalt kapitalbehov. Belåningsgrad bruker samlet gjeld / pris uten omkostninger. Kontantstrøm per måned = (årlig leie − samlet drift − renter og avdrag) / 12. Yield bruker pris uten omkostninger, og er ikke avkastning på egenkapital.</p><p>Ukjente kostnader er ikke null. Vedlikehold, ledighet, forvaltning, forsikring, strøm og eier-/leietakerfordeling må avklares. Med dokumentets delsum er avkastning etter drift og kontantstrøm foreløpige, ikke full nettoavkastning; kostnadsår kan være ukjent eller avvike fra leieåret. Ingen prisjustering. Fullstendige beregninger krever komplett drift og finansiering for samme år.</p>
          <dl className="source-summary">{(['P', 'L', 'D', 'cashRequired', 'sharedAnnualPayment'] as const).map(field => <div key={field}><dt>{{ P: 'Pris inkl. fellesgjeld', L: 'Årlig leie', D: 'Årlig eierbetalt drift', cashRequired: 'Kontantbehov', sharedAnnualPayment: 'Årlig fellesgjeldbetaling' }[field]}</dt><dd>{number(basis[field])} kr · {basis.provenance[field]}</dd></div>)}</dl><ul>{[...new Set([...basis.issues, ...scenario.issues])].map(issue => <li key={issue}>{issue}</li>)}</ul><button type="button" className="quiet-button" onClick={openBasis}>Rediger økonomigrunnlag ↗</button>
        </details>
      </section>
      <RiskOverview risks={risks} onDetails={() => show('risk')} onSource={showRiskSource}>{property.outcome && <div className="risk-report-upload"><label htmlFor="overview-report-file">{reportSlot.selected ? 'Bytt separat tilstandsrapport (PDF)' : 'Legg til separat tilstandsrapport (PDF)'}</label><input id="overview-report-file" type="file" accept="application/pdf,.pdf" disabled={busy || reportSlot.status === 'loading' || reportSlot.status === 'selecting'} onChange={event => { setDetail(null); void importClient.select(event.currentTarget.files?.[0] ?? null, session.prospectus, 'report') }} /><p>Integrert rapport brukes som standard. Kontroller at en separat rapport gjelder samme eiendom.</p>{reportSlot.status !== 'idle' && <ImportProgress slot={reportSlot} />}{(reportSlot.status === 'loading' || reportSlot.status === 'selecting') && <button type="button" className="quiet-button" onClick={() => { importClient.abort(); dispatch({ type: 'import-abandon' }) }}>Avbryt rapportimport</button>}{reportSlot.selected && <button type="button" className="quiet-button" onClick={() => { importClient.abort(); dispatch({ type: 'import-restore-integrated' }) }}>Bruk integrert rapport igjen</button>}</div>}</RiskOverview>
      <section className="analysis-documentation" aria-labelledby="documentation-heading"><div className="investment-section-heading"><div><p className="eyebrow">DOKUMENTASJON</p><h2 id="documentation-heading">Kilder og kontrollstatus.</h2></div><button type="button" className="quiet-button" onClick={() => show('sources')}>Åpne originaldokument ↗</button></div>
        <p className="metric-caption">Dokumentuttrekk og scenarioer må kontrolleres mot originalen. Juridisk og teknisk dekning kan være ufullstendig.</p>
        {property.outcome && <details><summary>Dokumentstatus og videre analyse</summary><p>{property.outcome.pageCount} fysiske sider · {property.outcome.documentName}</p>{property.selected && <EconomyAnalysisControl key={`${property.selected.hash}:${session.prospectus.generation}`} outcome={property.outcome} selected={property.selected} generation={session.prospectus.generation} dispatch={dispatch} onSource={page => showOriginal(page)} />}</details>}
      </section>
      <section className="investment-details" aria-label="Fordypning"><button type="button" className="detail-link" onClick={() => show('risk')}><span className="eyebrow">01 / EIENDOMMEN</span><strong>Forhold å ta stilling til ↗</strong><span>Juridiske forhold, teknisk tilstand og mangler</span></button><button type="button" className="detail-link" data-testid="open-financial-basis" onClick={openBasis}><span className="eyebrow">02 / ØKONOMIEN</span><strong>Bak tallene ↗</strong><span>Leie, drift og egne forutsetninger</span></button><button type="button" className="detail-link" onClick={() => show('sources')}><span className="eyebrow">03 / DOKUMENTASJON</span><strong>Etterprøv grunnlaget ↗</strong><span>Originalkilder og kontrollstatus</span></button></section>
    </main><footer className="investment-footer"><span>Property Acquisition Agent</span><span>Lokal økt · dokumenterte kilder og egne forutsetninger</span></footer>
    <dialog ref={dialog} className="investment-dialog" aria-labelledby="detail-title" onClose={() => setDetail(null)}><div className="dialog-heading"><h2 id="detail-title">{detail === 'risk' ? 'Et nærmere blikk.' : detail === 'assumptions' ? 'Dine økonomiske forutsetninger.' : 'Kildene bak eiendommen.'}</h2><button type="button" className="quiet-button" aria-label="Lukk fordypning" onClick={() => setDetail(null)}>Lukk ×</button></div>
      {detail === 'assumptions' ? <AssumptionsForm key={session.prospectus.prospectus.selected?.hash ?? session.listing.url} session={session} dispatch={dispatch} onDone={() => setDetail(null)} /> : detail === 'risk' ? <><RiskDetails risks={risks} onSource={showRiskSource} /><button type="button" className="primary-action" onClick={() => { setDetail(null); onOpen('report', controlDraft) }}>{isFinancialConfirmed(session) ? 'Åpne rapportkontroll' : 'Kontroller økonomigrunnlag først'}</button></> : <><p>Fra dokumentet, dokumentets estimater og egne forutsetninger har forskjellig opphav. Brukerens kontrollstatus vises separat.</p>{property.outcome ? <><p>{property.outcome.documentName} · {property.outcome.pageCount} fysiske sider</p>{property.outcome.propertyIdentity.filter(item => item.kind === 'address').map((item, index) => <div className="source-summary" key={index}><strong>{item.value} · Fra dokumentet, ubekreftet</strong><p><q>{item.source.quote}</q> · fysisk PDF-side {item.source.pdfPage}</p><button type="button" className="quiet-button" onClick={() => showOriginal(item.source.pdfPage)}>Åpne originalside</button></div>)}<button type="button" className="quiet-button" onClick={() => showOriginal(1)}>Åpne salgsoppgavens første side ↗</button></> : <p>Ingen gjeldende importert salgsoppgave.</p>}<button type="button" className="primary-action" onClick={() => { setDetail(null); openBasis() }}>Åpne full dokument- og økonomikontroll</button>
        {sourceIssue && <p className="field-issue" role="status">{sourceIssue}</p>}{(sourcePage !== null || sourceIssue !== null) && original && <PdfViewer selected={original} highlight={sourceRegion?.pdfPage === sourcePage ? sourceRegion?.region : null} pageNumber={sourcePage} sourceIssue={sourceIssue} zoom={zoom} onPage={setSourcePage} onZoom={setZoom} />}</>}
    </dialog>
  </>
}
