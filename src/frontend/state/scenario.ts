import Big from 'big.js'
import type { RecurringField } from '../../contracts/financial-input.ts'
import type { FinancialIssue } from '../../contracts/financial-validation.ts'
import type { ScenarioBasis, ScenarioValue } from '../../domain/financial-scenario.ts'
import { validateFinancialBasis } from '../../domain/financial-basis.ts'
import { importEconomyDraft } from '../../domain/document-import.ts'
import { economySuggestions, effectiveEconomyFields } from '../../domain/source-economy.ts'
import { validateListingUrl } from '../../domain/listing.ts'
import type { RentEstimate } from '../../contracts/rent-estimate.ts'
import type { SessionState } from './session.ts'

const Decimal = Big()
Decimal.strict = true
// Only the versioned fictional mixed-12.pdf receives these demo assumptions.
const publicDemoHash = 'c6869c2bb7964b09f843829a98e322bcc40e4837b64aec8fae7cc3a3fc04b83d'
const onlyControlPending = (issue: FinancialIssue) => issue.code === 'unconfirmed-value' || issue.code === 'unconfirmed-zero'

/** Read-only adapter. Unconfirmed candidates stay unconfirmed; conflicts never become assumptions. */
export function selectScenarioBasis(session: SessionState, rent: RentEstimate | null = null): ScenarioBasis {
  const slot = session.prospectus.prospectus
  const listingDraft = session.listing.draft
  const staleDocument = (slot.selected !== null || slot.status === 'selecting')
    && (slot.status !== 'imported' || !slot.outcome || slot.selected?.hash !== slot.outcome.reportHash)
  const staleListing = listingDraft !== null && (session.listing.status !== 'ready'
    || validateListingUrl(session.listing.url)?.listingCode !== listingDraft.original.listingCode)
  if (staleDocument || staleListing) return { P: null, L: null, D: null, cashRequired: null, sharedAnnualPayment: null, year: null,
    issues: ['Dokument-/importgrunnlaget er ikke gjeldende. Fullfør importen før et nytt scenario vises.'],
    provenance: { P: 'Ukjent', L: 'Ukjent', D: 'Ukjent', cashRequired: 'Ukjent', sharedAnnualPayment: 'Ukjent' } }
  const input = { values: session.financial, sources: session.sources, costItems: session.costItems }
  // Each value keeps its own year dependencies; an invalid J never removes yield.
  const independent = validateFinancialBasis(input, [])
  const issues: string[] = []
  const fieldIssues: Partial<Record<'P' | 'L' | 'D', string[]>> = {}
  const provenance: Record<ScenarioValue, string> & Partial<Record<'sharedDebt' | 'purchaseCosts', string>> = { P: 'Ukjent', L: 'Ukjent', D: 'Ukjent', cashRequired: 'Ukjent', sharedAnnualPayment: 'Ukjent' }
  const value = (field: 'P' | 'L' | 'D'): string | null => {
    const validated = independent.fields[field]
    const blocking = validated.issues.filter(issue => !onlyControlPending(issue))
    const source = session.sources[field]
    if (source.kind && source.description.trim()) provenance[field] = `${source.kind === 'source' ? 'Oppgitt kilde' : 'Egen forutsetning'}: ${source.description}`
    if (blocking.length) { fieldIssues[field] = blocking.map(issue => `${issue.message} ${issue.action}`); return null }
    return 'normalization' in validated ? validated.normalization?.annualValue ?? null : validated.decimal
  }
  let P = value('P'), D = value('D')
  let L = value('L')
  const currentOutcome = slot.status === 'imported' && slot.selected?.hash === slot.outcome?.reportHash ? slot.outcome : null
  const vacantRent = !session.rentManuallyEdited && session.financial.L.rawValue.trim() === '' && session.financial.L.period === '' && session.financial.L.year === ''
    && session.sources.L.kind === '' && session.sources.L.description.trim() === '' && !session.sources.L.conflict && session.sources.L.rentNature === ''
  const demo = currentOutcome?.reportHash === publicDemoHash
  const demoRent = demo && vacantRent
  const automaticRent = !demoRent && vacantRent && rent?.status === 'estimated' && rent.annual !== null && currentOutcome?.reportHash === rent.documentHash
    && rent.property.documentHash === currentOutcome.reportHash && rent.property.documentName === currentOutcome.documentName
  if (demoRent) {
    L = '252000'
    provenance.L = 'Fiktiv leieforutsetning for demoen · 2026'
  }
  const rentYear = demoRent ? '2026' : automaticRent ? rent.statisticsYear : null
  if (automaticRent) {
    L = rent.annual
    provenance.L = `SSB-referanse · tabell 09897 · ${rent.statisticsYear}-nivå · ubekreftet`
    issues.push(`Automatisk leieforutsetning er en statistisk SSB-referanse, ikke dokumentert leie eller individuell markedsleie. Scenarioår ${rentYear}; SSB-nivå ${rent.statisticsYear} uten prisjustering. Ledighet og eierbetalt drift er ikke trukket fra.`)
  }
  const yearFor = (field: RecurringField) => independent.fields[field].normalization?.year ?? null
  const effectiveRentYear = rentYear ?? yearFor('L')
  let year = effectiveRentYear ?? yearFor('D')
  if (L !== null && D !== null && effectiveRentYear !== yearFor('D')) {
    D = null
    issues.push('Leie og driftskostnader gjelder ulike år. Nettoyield og kontantstrøm kan ikke beregnes.')
  }
  let preliminaryOperatingSubtotal: string | null = null, preliminaryCostYear: string | null = null
  let preliminaryCostAssumption: string | null = null
  let cashRequired: string | null = null, sharedAnnualPayment: string | null = null
  let sharedDebt: string | null = null, purchaseCosts: string | null = null
  const outcome = slot.status === 'imported' && slot.selected?.hash === slot.outcome?.reportHash ? slot.outcome : null
  const listing = session.listing.status === 'ready' ? listingDraft : null
  const draft = outcome ? importEconomyDraft(outcome, session.prospectus.corrections, session.prospectus.completeOperatingCosts) : listing
  if (draft) {
    const suggested = economySuggestions(draft, { requireReview: false, sourceLabel: outcome ? 'Dokument' : 'FINN' })
    const label = outcome ? `Fra salgsoppgave ${outcome.documentName} · kildekontroll kan gjenstå` : `Fra FINN ${listing!.original.url} · kildekontroll kan gjenstå`
    // An entered invalid/conflicting/manual value is never silently replaced by an import candidate.
    if (session.financial.P.rawValue.trim() === '' && !session.sources.P.conflict && !session.listing.manualFields.includes('P') && suggested.P !== null) { P = suggested.P; provenance.P = label }
    if (session.financial.D.rawValue.trim() === '' && !session.sources.D.conflict && !independent.fields.D.issues.some(issue => issue.target === 'cost') && !session.listing.manualFields.includes('D') && suggested.D !== null
      && (effectiveRentYear === null || effectiveRentYear === suggested.year)) { D = suggested.D; provenance.D = label; year ??= suggested.year }
    const untouchedDrift = session.financial.D.rawValue.trim() === '' && session.financial.D.period === '' && session.financial.D.year === ''
      && session.sources.D.kind === '' && session.sources.D.description.trim() === '' && !session.sources.D.conflict
      && !session.listing.manualFields.includes('D') && session.costItems.length === 0
    if (demo && untouchedDrift && (effectiveRentYear === null || effectiveRentYear === '2026')) {
      D = '48000'
      year ??= '2026'
      provenance.D = 'Fiktiv samlet drift for demoen · 2026'
    }
    if (D === null && untouchedDrift && (suggested.preliminaryOperatingSubtotal !== null || suggested.preliminaryCostScenario !== null)) {
      preliminaryOperatingSubtotal = suggested.preliminaryOperatingSubtotal ?? suggested.preliminaryCostScenario!.annualCosts
      preliminaryCostAssumption = suggested.preliminaryOperatingSubtotal === null ? suggested.preliminaryCostScenario!.assumption : null
      if (preliminaryCostAssumption) issues.push(preliminaryCostAssumption)
      preliminaryCostYear = suggested.preliminaryCostYear
      issues.push(`Foreløpig drift er bare en kjent delsum. Kostnadsår: ${preliminaryCostYear ?? 'ukjent'}. Leieår/-nivå: ${effectiveRentYear ?? 'ukjent'}; blandede prisnivåer uten prisjustering. Manglende kostnader er ikke null.`)
    }
    // A different manual price cannot borrow purchase funding from the original listing.
    const priceMatches = P !== null && suggested.P !== null && new Decimal(P).eq(suggested.P)
    if (priceMatches) {
      cashRequired = suggested.cashRequired
      sharedAnnualPayment = suggested.sharedAnnualPayment
      provenance.cashRequired = label
      provenance.sharedAnnualPayment = label
      const fields = effectiveEconomyFields(draft)
      const available = (id: string) => {
        const field = fields.find(item => item.id === id)
        const reviewed = draft.corrections[id]?.reviewed === true || (!draft.corrections[id] && field?.source !== null)
        return field?.status === 'available' && reviewed && field.amount !== null && new Decimal(field.amount).gte('0') ? field.amount : null
      }
      sharedDebt = available('sharedDebt')
      purchaseCosts = available('purchaseCosts')
      provenance.sharedDebt = label
      provenance.purchaseCosts = label
      const debt = fields.find(field => field.id === 'sharedDebtPayment')
      if (sharedAnnualPayment !== null && sharedAnnualPayment !== '0' && (year === null || debt?.year !== year)) {
        sharedAnnualPayment = null
        issues.push('Fellesgjeldsbetaling må gjelde samme år som scenarioets leie og drift.')
      }
    } else issues.push('Registrert pris og dokumentets prisgrunnlag er ikke avstemt. Dokumentets kontantbehov brukes ikke.')
    issues.push(...suggested.issues.filter(issue => !(D !== null && issue.startsWith('Full D '))
      && !(sharedAnnualPayment !== null && issue.startsWith('Full J '))))
  }
  // Missing values remain null. This selector never dispatches, changes a revision or confirms a field.
  for (const [field, amount] of Object.entries({ P, L, D })) if (amount === null) issues.push(...(fieldIssues[field as 'P' | 'L' | 'D'] ?? []))
  return { P, L, D, cashRequired, sharedAnnualPayment, sharedDebt, purchaseCosts, preliminaryOperatingSubtotal, preliminaryCostYear, preliminaryCostAssumption, year, issues: [...new Set(issues)], provenance }
}
