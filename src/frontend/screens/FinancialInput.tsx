import Big from 'big.js'
import type { ScreeningDraft } from '../investment/InvestmentOverview.tsx'
import { formatFinancialDecimal } from '../../presentation/finance.ts'
import { calculateFinancialMetrics } from '../../domain/finance.ts'
import { parseFinancialDecimal } from '../../domain/validation.ts'
import type { ListingClient } from '../analysis/listing-client.ts'
import { useEffect, useRef } from 'react'
import type { Dispatch } from 'react'
import type { FinancialField, RegisteredFinancialInput } from '../../contracts/financial-input.ts'
import { RegisteredPeriodSchema } from '../../contracts/financial-input.ts'
import type { CostItem, FinancialSources } from '../../contracts/financial-basis.ts'
import { validateFinancialBasis } from '../../domain/financial-basis.ts'
import { confirmationCandidate, isFinancialConfirmed } from '../state/session.ts'
import type { SessionAction, SessionState } from '../state/session.ts'
import { evaluateKnownDeficiencies } from '../../domain/screening.ts'
import { financialNames, plainFinancialText } from './control-language.ts'
import { SourceNote, CostBreakdownInput } from './FinancialBasisInput.tsx'

const fields: { id: FinancialField; label: string; description: string; unit: string }[] = [
  { id: 'P', label: 'Totalpris', description: 'Inklusive eventuell fellesgjeld, uten kjøpsomkostninger.', unit: 'NOK' },
  { id: 'L', label: 'Brutto leieinntekt', description: 'Leieinntekt for det aktuelle objektet og året du oppgir.', unit: 'NOK' },
  { id: 'D', label: 'Eierbetalte driftskostnader', description: 'Eierbetalt drift uten renter og avdrag. Unngå dobbelttelling.', unit: 'NOK' },
  { id: 'J', label: 'Gjeldsbetjening', description: 'Renter og avdrag inklusive eventuell fellesgjeld.', unit: 'NOK' },
  { id: 'Ymin', label: 'Minimumskrav til nettoyield', description: 'Ditt eget avkastningskrav i prosent.', unit: '%' },
]

export function FinancialInput({ financial, sources, costItems, dispatch, session, screeningDraft, compact = false }: {
  listingClient?: ListingClient
  compact?: boolean
  screeningDraft?: ScreeningDraft | null
  financial: RegisteredFinancialInput
  sources: FinancialSources
  costItems: CostItem[]
  session: SessionState
  dispatch: Dispatch<SessionAction>
}) {
  const validation = validateFinancialBasis({ values: financial, sources, costItems })
  const candidate = confirmationCandidate(session)
  const attempted = session.confirmationAttempts > 0
  const attemptValidation = validateFinancialBasis(candidate)
  const assessment = evaluateKnownDeficiencies({ financialBasis: candidate })
  const confirmed = isFinancialConfirmed(session)
  const metrics = calculateFinancialMetrics(candidate)
  const netto = metrics.netYield.value
  const cash = metrics.cashFlowBeforeTax.value
  const previewNet = netto?.kind === 'ratio' ? `${formatFinancialDecimal(new Big(netto.numerator).times('100').div(netto.denominator).toFixed(2))} %` : 'Mangler grunnlag'
  const previewCash = cash?.kind === 'amount' ? `${formatFinancialDecimal(new Big(cash.amount).div('12').toFixed(0))} kr/mnd` : 'Mangler grunnlag'
  const scenarioValues = screeningDraft ? ([
    ['L', screeningDraft.year ? screeningDraft.L : null], ['D', screeningDraft.year ? screeningDraft.D : null],
    ['J', screeningDraft.year ? screeningDraft.J : null], ['Ymin', screeningDraft.minimumYield],
  ] as const).filter(([field, value]) => value !== null && parseFinancialDecimal(value) !== null
    && !parseFinancialDecimal(value)?.startsWith('-') && !financial[field].confirmed && !sources[field].conflict
    && (financial[field].rawValue !== value || attemptValidation.fields[field].issues.length > 0)) : []
  const copyScenario = () => {
    for (const [field, value] of scenarioValues) {
      if (value === null) continue
      dispatch({ type: 'register-value', field, rawValue: value })
      dispatch({ type: 'register-source', field, source: { kind: 'assumption', description: 'Kopiert fra scenarioet i investeringsoversikten.', conflict: null } })
      if (field !== 'Ymin' && screeningDraft?.year) {
        dispatch({ type: 'register-period', field, period: 'year' })
        dispatch({ type: 'register-year', field, year: screeningDraft.year })
      }
      if (field === 'L') dispatch({ type: 'register-rent-nature', rentNature: 'expected' })
    }
  }
  const describe = compact ? plainFinancialText : (text: string) => text
  const confirm = () => {
    dispatch({ type: 'confirm-financial' })
    if (compact && attemptValidation.issues.length === 0) dispatch({ type: 'navigate', step: 'tilstandsrapport' })
  }
  const costDetails = <CostBreakdownInput compact={compact} financial={financial} result={validation.costBreakdown} issues={validation.issues} dispatch={dispatch} />
  const costDisclosure = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    // Hold panelet åpent ved sletting av siste post, så «Legg til» kan få fokus.
    if (costItems.length > 0 && costDisclosure.current) costDisclosure.current.open = true
  }, [costItems.length])
  const focusedAttempt = useRef(session.confirmationAttempts)
  useEffect(() => {
    if (focusedAttempt.current === session.confirmationAttempts) return
    focusedAttempt.current = session.confirmationAttempts
    const first = attemptValidation.issues[0]
    if (!first) return
    const costIndex = /^Kostnadspost (\d+)/.exec(first.message)?.[1]
    const costItem = costIndex ? costItems[Number(costIndex) - 1] : undefined
    const costResult = costIndex ? attemptValidation.costBreakdown.items[Number(costIndex) - 1] : undefined
    // Domain avgjør feilen; dette velger bare riktig kontroll for rettingen.
    const costControl = first.code === 'invalid-cost-inclusion' ? 'included'
      : costItem?.label.trim() === '' ? 'label'
        : costResult?.amount === null || costResult?.amount.startsWith('-') ? 'amount' : 'debt'
    const sourceId = first.code === 'source-conflict' ? `conflict-value-${first.field}`
      : first.code === 'missing-rent-nature' ? 'rent-nature-L'
        : sources[first.field].kind === '' || first.code === 'unsupported-actual-rent' ? `source-kind-${first.field}` : `source-${first.field}`
    const id = first.target === 'period' ? `period-${first.field}` : first.target === 'year' ? `year-${first.field}`
      : first.target === 'source' ? sourceId : first.target === 'confirmation' ? `zero-${first.field}`
        : first.target === 'cost' && costItem ? `${costItem.id}-${costControl}` : `value-${first.field}`
    const input = document.getElementById(id)
    const disclosure = input?.closest('details')
    if (disclosure) disclosure.open = true
    input?.focus()
    // Bare et nytt eksplisitt forsøk flytter fokus, ikke løpende retting.
  }, [session.confirmationAttempts, attemptValidation, sources, costItems])
  return (
    <section className="financial-input" aria-labelledby="registration-title">
      <div className="registration-intro">
        <h2 id="registration-title" className={compact ? 'visually-hidden' : undefined}>Økonomiske forutsetninger</h2>
        {!compact && <p>For hvert beløp trenger PAA å vite hvor tallet kommer fra. Leie, drift og gjeldsbetaling må gjelde samme år.</p>}
        {scenarioValues.length > 0 && <button className="secondary-action" type="button" onClick={copyScenario}>Kopier tall fra investeringsoversikten</button>}
        <dl className="control-preview" aria-label="Forhåndsvisning av tallene" aria-live="polite">
          <div><dt>Avkastning etter drift</dt><dd data-testid="control-preview-net">{previewNet}</dd></div>
          <div><dt>Kontantstrøm før skatt</dt><dd data-testid="control-preview-cash">{previewCash}</dd></div>
        </dl>
        {cash === null && metrics.cashFlowBeforeTax.issues[0] && <p className="meta">{describe(metrics.cashFlowBeforeTax.issues[0].action)}</p>}
      </div>
      {fields.map(({ id, label, description, unit }) => {
        const value = financial[id]
        const visibleIssues = attempted ? attemptValidation.fields[id].issues : []
        const sourceErrors = validation.fields[id].issues
          .filter((entry) => entry.code === 'source-conflict' || entry.code === 'unsupported-actual-rent')
          .map((entry) => `source-issue-${id}-${entry.code}`).join(' ')
        const costErrors = validation.fields[id].issues.some((entry) => entry.target === 'cost')
        const name = compact ? financialNames[id] : id
        const source = <SourceNote fieldName={name} field={id} value={value.rawValue} sources={sources} issues={validation.fields[id].issues} errorDescription={`${sourceErrors} ${visibleIssues.some((issue) => issue.target === 'source') ? `field-issues-${id}` : ''}`.trim()} dispatch={dispatch} />
        const recurring = id === 'L' || id === 'D' || id === 'J'
        const periodUnit = recurring ? { year: 'kr/år', month: 'kr/mnd', unknown: 'kr', '': 'kr' }[financial[id].period] : 'kr'
        const displayUnit = compact && unit === 'NOK' ? periodUnit : unit
        const period = recurring ? (
          <div className="period-context">
            <div className="period-field">
              <label htmlFor={`period-${id}`}>Periode{!compact && ` for ${id}`}</label>
              <select
                id={`period-${id}`}
                aria-describedby={visibleIssues.length ? `field-issues-${id}` : undefined}
                aria-invalid={visibleIssues.some((issue) => issue.target === 'period') || undefined}
                value={financial[id].period}
                onChange={(event) => dispatch({
                  type: 'register-period', field: id,
                  period: RegisteredPeriodSchema.parse(event.target.value),
                })}
              >
                <option value="">Ikke oppgitt</option>
                <option value="year">År</option>
                <option value="month">Måned</option>
                <option value="unknown">Ukjent</option>
              </select>
            </div>
            <div className="year-field">
              <label htmlFor={`year-${id}`}>År{!compact && ` for ${id}`}</label>
              <input
                id={`year-${id}`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                aria-describedby={visibleIssues.length ? `field-issues-${id}` : undefined}
                aria-invalid={visibleIssues.some((issue) => issue.target === 'year') || undefined}
                value={financial[id].year}
                onChange={(event) => dispatch({ type: 'register-year', field: id, year: event.target.value })}
              />
            </div>
          </div>
        ) : null
        return (
          <div className="financial-row" key={id} role="group" aria-labelledby={`label-${id}`}>
            <div className="registered-value">
              <label id={`label-${id}`} htmlFor={`value-${id}`}>{compact ? name : `${label} (${id})`}</label>
              <p className={compact ? 'visually-hidden' : 'meta field-definition'} id={`hint-${id}`}>{description}</p>
              <div className="value-control">
                <input
                  id={`value-${id}`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby={`hint-${id} unit-${id} status-${id} source-summary-${id} ${visibleIssues.length ? `field-issues-${id}` : ''} ${sourceErrors}${costErrors ? ' cost-issues' : ''}`.trim()}
                  aria-invalid={visibleIssues.length || sourceErrors || costErrors ? true : undefined}
                  value={value.rawValue}
                  onChange={(event) => dispatch({ type: 'register-value', field: id, rawValue: event.target.value })}
                />
                <span id={`unit-${id}`} className="field-unit">{displayUnit}</span>
              </div>
              <p className="meta field-status" id={`status-${id}`}>
                {value.rawValue === '' ? 'Ikke oppgitt' : value.rawValue === '0' ? '0 registrert' : 'Registrert'} · {value.confirmed ? 'Bekreftet' : session.changedFields.includes(id) ? 'Endret — må kontrolleres på nytt' : 'Ubekreftet'}
              </p>
            </div>
            {compact ? <details className="control-field-details">
              <summary>{recurring ? 'Kilde, periode og år' : 'Kilde og merknad'}</summary>
              {period}
              {source}
            </details> : <>{period ?? <div className="unchanged-period" aria-hidden="true" />}{source}</>}
            <div className="field-review">
              {recurring && (!compact || financial[id].period === 'month') && <p className="meta" id={`normalization-${id}`}>
                {validation.fields[id].normalization
                  ? `Registrert ${value.rawValue} NOK × ${validation.fields[id].normalization.factor} = ${validation.fields[id].normalization.annualValue} NOK/år · ${validation.fields[id].normalization.year}.`
                  : 'Oppgi beløp, periode og år for å beregne årsverdien.'}
              </p>}
              {validation.fields[id].decimal === '0' && id !== 'P' && <label className="zero-confirmation" htmlFor={`zero-${id}`}>
                <input type="checkbox" id={`zero-${id}`} checked={session.explicitZeros.includes(id)}
                  aria-describedby={visibleIssues.length ? `field-issues-${id}` : `status-${id}`}
                  aria-invalid={visibleIssues.some((issue) => issue.code === 'unconfirmed-zero') || undefined}
                  onChange={(event) => dispatch({ type: 'check-zero', field: id, checked: event.target.checked })} />
                Jeg har kontrollert at {compact ? name.toLowerCase() : id} er 0 {unit}.
              </label>}
              {visibleIssues.length > 0 && <div id={`field-issues-${id}`}>{visibleIssues.map((issue) =>
                <p className="field-issue" key={`${issue.code}-${issue.message}`}>{describe(issue.message)} {describe(issue.action)}</p>)}</div>}
            </div>
          </div>
        )
      })}
      {compact || screeningDraft ? <details className="control-disclosure" ref={costDisclosure}>
        <summary>Spesifiser kostnadsinnhold ved behov</summary>
        {costDetails}
      </details> : costDetails}
      <div className="registration-note">
        <p>Tomme felt betyr ukjent. Bekreft eksplisitt hvis et beløp er 0.</p>
        <button id="confirm-financial" className="primary-action" type="button" onClick={confirm}>Bekreft tallgrunnlaget</button>
        <p role="status" aria-live="polite" id="confirmation-status">{confirmed ? 'Tallgrunnlaget er bekreftet. Tilstandsrapport er tilgjengelig.'
          : session.changedFields.length ? `Endret grunnlag: ${session.changedFields.map(field => compact ? financialNames[field].toLowerCase() : field).join(', ')}. Kontroller og bekreft på nytt.`
            : attempted ? 'Tallgrunnlaget er ubekreftet. Kontroller feltene og bekreft på nytt.' : ''}</p>
        {attempted && !confirmed && assessment.status === 'information-required' && <section className="local-deficiencies" aria-labelledby="deficiency-heading">
          <h2 id="deficiency-heading">{assessment.recommendation}</h2>
          <p>{describe(assessment.explanation)}</p>
          <p>{describe(assessment.nextAction)}</p>
        </section>}
        {confirmed && !compact && <button id="next-step" className="secondary-action" type="button" onClick={() => dispatch({ type: 'navigate', step: 'tilstandsrapport' })}>Fortsett til Tilstandsrapport</button>}
      </div>
    </section>
  )
}
