import type { ImportClient } from '../analysis/import-client.ts'
import { ProspectusImport, ImportCoverageControl } from './ProspectusImport.tsx'
import { analysisModeLabel } from '../../contracts/analysis-http.ts'
import { useEffect, useRef } from 'react'
import { validateTg3Resolution } from '../../domain/tg3-resolution.ts'
import { sourceTarget } from '../pdf/source-page.ts'
import { SourceReview } from '../pdf/SourceReview.tsx'
import { Tg3Resolution, PreviousTg3Resolution } from './Tg3Resolution.tsx'
import { FindingControl } from './FindingControl.tsx'
import { LimitationReviewControl } from './LimitationReview.tsx'
import { FindingListControl } from './FindingListControl.tsx'
import type { Dispatch } from 'react'
import type { ReportClient } from '../analysis/report-client.ts'
import { reportDeficiencies, analysisStatus, currentFinding, findingListAssessment } from '../state/report.ts'
import type { SessionAction, SessionState } from '../state/session.ts'
import { isFinancialConfirmed } from '../state/session.ts'

export function ReportAnalysis({ session, dispatch, client, importClient, compact = false }: {
  session: SessionState; dispatch: Dispatch<SessionAction>; client: ReportClient; importClient?: ImportClient; compact?: boolean
}) {
  const imported = Boolean(session.prospectus.prospectus.selected)
  const report = session.report
  const list = useRef<HTMLHeadingElement>(null)
  const selectedButton = useRef<HTMLButtonElement>(null)
  const outcome = report.outcome
  const extraction = outcome?.status === 'completed' ? outcome : outcome?.partialResult
  const coverageChecked = session.prospectus.identityChecked && session.prospectus.areaChecked
  const showFindings = compact
    ? report.status === 'completed' && (coverageChecked || !report.documentImportGate?.coverageComplete)
    : session.currentStep === 'kontroller-funn'
  const deficiencies = reportDeficiencies(report)
  const listAssessment = findingListAssessment(report)
  const selectedFinding = report.view.findingId ? currentFinding(report, report.view.findingId) : null
  const selectedCandidate = [...(extraction?.findings ?? []), ...(extraction?.uncertainCandidates ?? [])].find(candidate => candidate.findingId === report.view.findingId)
  const selectedRejected = report.findingControls.some(control => control.findingId === report.view.findingId && control.rejection)
  const summary = selectedFinding ? `${selectedFinding.grade} · ${selectedFinding.description}` : selectedCandidate ? `${selectedRejected ? 'Brukeravvist KI-uttrekk' : 'Usikkert funn'} · ${selectedCandidate.original.description}` : report.view.pdfPage !== null && report.selected ? `Originalrapport · ${report.selected.file.name}` : null
  const target = (source: unknown) => sourceTarget(source, { hash: report.selected?.hash ?? '', documentName: report.selected?.file.name.trim() ?? '' })
  const sourceIssue = !selectedFinding && selectedCandidate ? target(selectedCandidate.original.source).issue : null
  const onView = (view: typeof report.view) => dispatch({ type: 'report-view', generation: report.generation, view })
  useEffect(() => {
    const element = list.current
    if (!showFindings || report.status !== 'completed' || !element) return
    // Først synlig listestart, ikke seksjonens kant/padding, gir ferdiglistehendelse.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 1)) {
        dispatch({ type: 'report-list-visible', generation: report.generation })
        observer.disconnect()
      }
    }, { root: compact ? null : element.closest('.workspace'), threshold: 1 })
    observer.observe(element)
    return () => observer.disconnect()
  }, [report.status, report.generation, showFindings, dispatch, compact])
  const canStart = isFinancialConfirmed(session) && report.selected !== null && ['ready', 'failed'].includes(report.status)
  return <section className="financial-input report-analysis" aria-labelledby="report-next-title">
    <h2 id="report-next-title" className={compact ? 'visually-hidden' : undefined}>{session.currentStep === 'kontroller-funn' ? 'Sjekk funnene mot originalen' : 'Rapportgrunnlag'}</h2>
    {imported && importClient && (compact ? <>
      <ImportCoverageControl compact session={session} dispatch={dispatch} />
      <details className="control-disclosure">
        <summary>Legg til eller bytt separat rapport</summary>
        <ProspectusImport session={session} dispatch={dispatch} client={importClient} role="report" />
      </details>
    </> : <details className="control-disclosure" open={session.currentStep !== 'kontroller-funn' || undefined}>
      <summary>Rapportområde, tilhørighet og fil</summary>
      <ImportCoverageControl session={session} dispatch={dispatch} />
      <ProspectusImport session={session} dispatch={dispatch} client={importClient} role="report" />
    </details>)}
    {!imported && <p>{analysisModeLabel(session.report.mode)}. Velg én tekstbasert PDF på høyst 30 sider og 50 MiB.</p>}
    {!imported && session.currentStep === 'tilstandsrapport' && <><label htmlFor="report-file">Velg tilstandsrapport (PDF)</label>
    <input id="report-file" type="file" accept="application/pdf,.pdf" onChange={event => { void client.select(event.currentTarget.files?.[0] ?? null, report) }} /></>}
    {!compact && report.selected && <details className="report-identity"><summary>Gjeldende dokument: <strong>{report.selected.file.name}</strong></summary><p>SHA-256: {report.selected.hash}</p></details>}
    {!compact && <p id="analysis-status">{analysisStatus(report)}</p>}
    {!imported && <p id="analysis-start-reason">{!isFinancialConfirmed(session) ? 'Kontroller og bekreft gyldig tallgrunnlag før analyse.'
      : !report.selected ? 'Velg én rapport før du starter analysen.'
        : report.status === 'completed' ? 'Uendret rapportuttrekk gjenbrukes. Velg en ny rapport for ny analyse.'
          : report.status === 'analysing' ? 'En analyse pågår. Ny start er sperret.' : report.status === 'failed' ? 'Start analyse gjør et nytt manuelt forsøk. En tidligere behandlet rapport kan avvises av duplikatsperren uten nytt analyseuttak.' : 'Start analyse sender den valgte rapporten én gang.'}</p>}
    {!imported && session.currentStep === 'tilstandsrapport' && <button className="primary-action" type="button" aria-disabled={!canStart} aria-describedby="analysis-start-reason" onClick={() => { void client.start(isFinancialConfirmed(session), report) }}>Start analyse</button>}
    {report.status === 'analysing' && <button className="secondary-action" type="button" onClick={() => {
      dispatch({ type: 'report-abandon' }); client.abort()
    }}>Avbryt analyse</button>}
    {report.status === 'failed' && report.previousFailure?.duplicateRejected && <p className="field-issue">Duplikatsperren avviste det nye forsøket (duplicate-analysis). Opprinnelig feil ({report.error}) og eventuelt delresultat er beholdt. Ingen ny analyse ble startet.</p>}
    {outcome?.status === 'failed' && <div className="field-issue">
      <p>{outcome.error.kind === 'document' ? 'Dokumentfeil' : 'Analysefeil'}: {outcome.error.code}.</p>
      <p>{outcome.error.reason ?? 'Årsaken er ikke kjent.'}</p>
      {outcome.error.target?.kind === 'page' && <p>Berørt PDF-side: {outcome.error.target.pdfPage}</p>}
      {outcome.error.target?.kind === 'finding' && <p>Berørt funn: {outcome.error.target.findingId}</p>}
    </div>}
    {(showFindings || outcome?.status === 'failed') && extraction && <section className="report-findings" aria-labelledby="findings-title"
      data-list-visible-generation={report.listVisibleGeneration ?? undefined}>
      <h2 ref={list} id="findings-title">{outcome?.status === 'failed' ? 'Delresultat — ufullstendig analyse' : listAssessment.confirmed ? 'Funnliste — bekreftet' : 'Funnliste — ikke bekreftet'}</h2>
      {outcome?.status === 'completed' && extraction.findings.length === 0 && extraction.uncertainCandidates.length === 0
        && <p>Analyse fullført — ingen TG2/TG3 funnet. {listAssessment.confirmed ? 'Den tomme listen er kontrollert og bekreftet av deg.' : 'Listen må fortsatt kontrolleres og bekreftes.'}</p>}
      <SourceReview report={report} summary={summary} sourceIssue={sourceIssue} onView={onView}>
      {outcome?.status === 'completed' && extraction.findings.length === 0 && extraction.uncertainCandidates.length === 0
        && <button className="secondary-action" type="button" onClick={() => onView({ ...report.view, findingId: null, pdfPage: 1 })}>Velg originalrapport for kontroll</button>}
      <ol className="finding-list">
        {[...extraction.findings, ...extraction.uncertainCandidates].map(candidate => {
          const finding = currentFinding(report, candidate.findingId)
          const control = report.findingControls.find(item => item.findingId === candidate.findingId)
          const resolution = report.tg3Resolutions.find(item => item.findingId === candidate.findingId)?.resolution ?? null
          const tg3Validation = finding?.grade === 'TG3' ? validateTg3Resolution(finding, resolution) : null
          return <li key={candidate.findingId}>
          {control?.rejection ? <>
          <h3><button ref={report.view.findingId === candidate.findingId ? selectedButton : undefined} className="finding-select" type="button" aria-pressed={report.view.findingId === candidate.findingId} onClick={() => onView({ ...report.view, findingId: candidate.findingId, pdfPage: target(candidate.original.source).page })}>Brukeravvist KI-uttrekk · {candidate.original.description}</button></h3>
          <p>Ikke aktivt rapportfunn · Avvist av deg · {candidate.findingId}</p>
          <p>Opprinnelig grad: {candidate.original.grade ?? 'Ikke oppgitt'} · Oppgitt dokument: {candidate.original.source?.documentName ?? 'Ikke oppgitt'} · Oppgitt PDF-side: {candidate.original.source?.pdfPage ?? 'Ikke oppgitt'}</p>
          </> : finding ? <>
          <h3><button ref={report.view.findingId === candidate.findingId ? selectedButton : undefined} className="finding-select" type="button" aria-pressed={report.view.findingId === finding.findingId} onClick={() => onView({ ...report.view, findingId: finding.findingId, pdfPage: finding.source.pdfPage })}>{finding.grade} · {finding.description}</button></h3>
          {report.documentImport?.technical.findings.find(item => item.findingId === candidate.findingId)?.sources.map((source, index) => <p key={index}><q>{source.quote}</q> · {source.documentName}, fysisk PDF-side {source.pdfPage}{source.printedPage ? `, trykt side ${source.printedPage}` : ''} <button type="button" className="secondary-action" onClick={() => onView({ ...report.view, findingId: candidate.findingId, pdfPage: source.pdfPage })}>Vis kildebelegg {index + 1}</button></p>)}
          <p>{finding.source.documentName} · PDF-side {finding.source.pdfPage} · {finding.findingId}</p>
          <p>{control?.correction ? 'Brukerkorrigert' : imported ? 'Lokalt dokumentuttrekk' : 'Opprinnelig KI-uttrekk'} · {control?.confirmedRevision === (control?.revision ?? 0) ? 'Kontrollert og bekreftet mot originalrapporten' : 'Ikke kontrollert'}</p>
          </> : <>
          <h3><button ref={report.view.findingId === candidate.findingId ? selectedButton : undefined} className="finding-select" type="button" aria-pressed={report.view.findingId === candidate.findingId} onClick={() => onView({ ...report.view, findingId: candidate.findingId, pdfPage: target(candidate.original.source).page })}>Usikkert funn · {candidate.original.description}</button></h3>
          <p>Opprinnelig grad: {candidate.original.grade ?? 'Ikke oppgitt'} · {candidate.findingId}</p>
          <p>Oppgitt dokument: {candidate.original.source?.documentName ?? 'Ikke oppgitt'} · Oppgitt PDF-side: {candidate.original.source?.pdfPage ?? 'Ikke oppgitt'} (usikker kilde)</p>
          {candidate.kind === 'uncertain' && <ul>{candidate.issues.map(issue => <li key={issue.code}>{issue.code}: {issue.reason}</li>)}</ul>}
          <ul>{candidate.original.uncertainties.map((text, index) => <li key={index}>{text}</li>)}</ul>
          </>}
          {finding?.grade === 'TG3' && <p>Separat TG3-status: {tg3Validation?.applicable ? 'Brukerbekreftet avklaring for førstevurdering' : resolution?.status === 'unresolved' && !tg3Validation?.errors.binding ? 'Registrert som Uavklart' : 'Uavklart — utilstrekkelig avklaringsgrunnlag'}</p>}
          {report.view.findingId === candidate.findingId && finding?.grade !== 'TG3' && resolution && <PreviousTg3Resolution resolution={resolution} />}
          {control?.draft && <p>Redigert utkast — ikke brukt</p>}
          {report.status === 'completed' && report.view.findingId === candidate.findingId && <FindingControl report={report} candidate={candidate} dispatch={dispatch} onRejected={() => selectedButton.current?.focus()} />}
          {report.status === 'completed' && report.view.findingId === candidate.findingId && finding?.grade === 'TG3' && <Tg3Resolution current={finding}
            findingId={candidate.findingId} generation={report.generation} resolution={resolution} dispatch={dispatch} />}
        </li>})}
      </ol>
      </SourceReview>
      {extraction.limitations.length > 0 && <div><h3>Begrensninger</h3><ul className="limitation-reviews">{extraction.limitations.map((text, index) => <LimitationReviewControl key={`${outcome?.requestId}-${report.listRevision}-${report.tg3Revision}-${index}-${text}`} report={report} index={index} dispatch={dispatch} />)}</ul></div>}
      {!compact && <p>Fullført analyse er ikke brukerens kontroll eller bekreftelse av funnlisten.</p>}
      {outcome?.status === 'completed' && <FindingListControl compact={compact} report={report} dispatch={dispatch} />}
    </section>}
    {!compact && deficiencies.status === 'information-required' && <aside className="local-deficiencies" aria-labelledby="report-deficiencies-title">
      <h2 id="report-deficiencies-title">{deficiencies.recommendation}</h2>
      <ul>{deficiencies.triggers.map((trigger, index) => <li key={index}>{trigger.message}</li>)}</ul>
      <p>{deficiencies.nextAction}</p>
    </aside>}
    {!compact && deficiencies.status === 'no-known-deficiencies' && <p className="report-sufficiency">Ingen kjent rapportmangel i det kontrollerte grunnlaget. Dette er ingen screeninganbefaling.</p>}
    {!compact && report.status === 'completed' && session.currentStep !== 'kontroller-funn' && <button className="secondary-action" type="button" onClick={() => dispatch({ type: 'navigate', step: 'kontroller-funn' })}>Gå til Kontroller funn</button>}
    {!compact && session.currentStep === 'kontroller-funn' && listAssessment.controlCompleted && <button className="primary-action" type="button" onClick={() => dispatch({ type: 'navigate', step: 'resultat' })}>{session.resultSnapshot ? 'Vis resultat' : 'Beregn og vis resultat'}</button>}
    {!compact && session.currentStep === 'kontroller-funn' && <button className="secondary-action" type="button" onClick={() => dispatch({ type: 'navigate', step: 'tilstandsrapport' })}>Tilbake til Tilstandsrapport</button>}
    {!compact && <button className="secondary-action" type="button" onClick={() => dispatch({ type: 'navigate', step: 'tallgrunnlag' })}>Tilbake til Tallgrunnlag</button>}
  </section>
}
