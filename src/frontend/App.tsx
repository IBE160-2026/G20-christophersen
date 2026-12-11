import { analysisModeLabel } from '../contracts/analysis-http.ts'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { ListingClient } from './analysis/listing-client.ts'
import { ImportClient } from './analysis/import-client.ts'
import { ReportClient } from './analysis/report-client.ts'
import { createInitialSession, isFinancialConfirmed, sessionReducer } from './state/session.ts'
import type { SessionAction } from './state/session.ts'
import { ControlWorkspace } from './ControlWorkspace.tsx'
import { useRentEstimate } from './investment/useRentEstimate.ts'
import { selectProperty } from './investment/property.ts'
import { InvestmentOverview } from './investment/InvestmentOverview.tsx'
import type { ScreeningDraft } from './investment/InvestmentOverview.tsx'
import type { ScenarioControls } from '../domain/financial-scenario.ts'
import { defaultScenarioFinancing } from '../domain/financing.ts'
import { selectScenarioBasis } from './state/scenario.ts'
import './investment/concept-a.css'

export default function App({ mode = 'demo' }: { mode?: 'demo' | 'live' }) {
  const [session, dispatch] = useReducer(sessionReducer, mode, createInitialSession)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [singlePage, setSinglePage] = useState(false)
  const [importClient] = useState(() => new ImportClient(dispatch))
  const [listingClient] = useState(() => new ListingClient(dispatch))
  useEffect(() => { listingClient.abort() }, [session.listing.generation, listingClient])
  useEffect(() => () => listingClient.abort(), [listingClient])
  const [client] = useState(() => new ReportClient(dispatch))
  const slot = session.prospectus.prospectus
  const localDocumentImport = slot.status === 'imported' || session.prospectus.report.status === 'imported'
  const rent = useRentEstimate(selectProperty(session).outcome)
  const objectKey = slot.status === 'imported' ? `document:${slot.selected?.hash}:${session.prospectus.generation}` : slot.status !== 'idle' ? `pending:${session.prospectus.generation}` : `listing:${session.listing.generation}`
  const [scenarioDraft, setScenarioDraft] = useState<{ key: string; controls: ScenarioControls } | null>(null)
  const rentKey = JSON.stringify([objectKey, session.financial.L, session.sources.L])
  const [rentDraft, setRentDraft] = useState<{ key: string; monthly: string } | null>(null)
  const rentOverride = rentDraft?.key === rentKey ? rentDraft.monthly : null
  const operatingKey = JSON.stringify([objectKey, session.financial.D, session.sources.D, session.costItems])
  const [operatingDraft, setOperatingDraft] = useState<{ key: string; monthly: string } | null>(null)
  const operatingOverride = operatingDraft?.key === operatingKey ? operatingDraft.monthly : null
  const registeredFinancing = slot.status === 'imported' ? session.prospectus.financing : session.listing.financing
  const defaults = defaultScenarioFinancing(selectScenarioBasis(session, rent.result))
  const controls = scenarioDraft?.key === objectKey ? scenarioDraft.controls : {
    equity: registeredFinancing.equity || defaults.equity,
    annualInterest: registeredFinancing.annualInterest || defaults.annualInterest,
    months: registeredFinancing.months || defaults.months,
  }
  const [minimumDraft, setMinimumDraft] = useState<{ key: string; value: string } | null>(null)
  const minimumYield = minimumDraft?.key === objectKey ? minimumDraft.value : session.financial.Ymin.rawValue || '6'
  const [screeningDraft, setScreeningDraft] = useState<{ key: string; draft: ScreeningDraft } | null>(null)
  const overview = useRef<HTMLButtonElement>(null)
  useEffect(() => () => { importClient.abort(); client.abort() }, [importClient, client])
  useEffect(() => {
    if (session.prospectus.prospectus.status === 'idle' && session.prospectus.report.status === 'idle') importClient.abort()
  }, [session.prospectus.generation, session.prospectus.prospectus.status, session.prospectus.report.status, importClient])
  useEffect(() => {
    if (session.report.status !== 'analysing') client.abort()
  }, [session.report.generation, session.report.status, client])
  const controlDispatch = useCallback((action: SessionAction) => {
    if (action.type === 'navigate') setControlsOpen(true)
    dispatch(action)
  }, [])
  const open = (section: 'basis' | 'report' | 'result' = 'basis', draft?: ScreeningDraft) => {
    setScreeningDraft(draft ? { key: objectKey, draft } : null)
    setSinglePage(slot.status === 'imported' && slot.outcome !== null)
    const step = section === 'result' && session.resultSnapshot ? 'resultat'
      : section === 'report' && isFinancialConfirmed(session) ? 'tilstandsrapport' : 'tallgrunnlag'
    dispatch({ type: 'navigate', step })
    setControlsOpen(true)
    window.scrollTo(0, 0)
  }
  return <div className="investment-shell">
    {controlsOpen ? <>
      <div className="control-heading app-header"><button type="button" className="quiet-button" onClick={() => { setControlsOpen(false); window.scrollTo(0, 0); requestAnimationFrame(() => overview.current?.focus()) }}>← Tilbake til investeringsoversikten</button><span className="meta">{localDocumentImport ? 'Offline · lokalt dokumentuttrekk' : analysisModeLabel(session.report.mode)}</span></div>
      <ControlWorkspace singlePage={singlePage} session={session} dispatch={controlDispatch} importClient={importClient} client={client} listingClient={listingClient} screeningDraft={screeningDraft?.key === objectKey ? screeningDraft.draft : null} />
    </> : <InvestmentOverview rent={rent} session={session} dispatch={dispatch} importClient={importClient} listingClient={listingClient} onOpen={open} overviewRef={overview} controls={controls} onControls={controls => setScenarioDraft({ key: objectKey, controls })} rentOverride={rentOverride} onScenarioRent={monthly => setRentDraft({ key: rentKey, monthly })} minimumYield={minimumYield} onMinimumYield={value => setMinimumDraft({ key: objectKey, value })} operatingOverride={operatingOverride} onScenarioOperating={monthly => setOperatingDraft({ key: operatingKey, monthly })} />}
  </div>
}
