import Big from 'big.js'
import type { FinancialScenario } from '../../domain/financial-scenario.ts'
import { compareScenarioCashFlow, compareScenarioYield } from '../../domain/thresholds.ts'
import { parseFinancialDecimal } from '../../domain/validation.ts'

export function assessScenario(scenario: FinancialScenario, rawMinimum: string, pending: boolean, partialCosts: boolean, reportIssues: string[]) {
  const { basis, noi, cashFlow } = scenario
  const minimum = parseFinancialDecimal(rawMinimum)
  const validMinimum = minimum !== null && new Big(minimum).gte('0')
  const yieldDecision = scenario.netYield === null || noi === null || basis.P === null || !validMinimum
    ? null : compareScenarioYield(noi, basis.P, minimum)
  const cashDecision = cashFlow === null ? null : compareScenarioCashFlow(cashFlow)
  const missing = [
    basis.L === null ? 'Oppgi forventet leie i økonomidelen.' : null,
    partialCosts || basis.D === null ? 'Oppgi samlet eierbetalt drift i økonomidelen.' : null,
    scenario.grossYield === null && basis.P === null ? 'Kontroller kjøpsprisen.' : null,
    !pending && scenario.J === null ? 'Kontroller kjøpsgrunnlaget, fellesgjelden og finansieringen.' : null,
    !validMinimum ? 'Oppgi et gyldig avkastningskrav.' : null,
  ].filter(issue => issue !== null)
  const fails = [
    yieldDecision?.status === 'breached' ? 'Avkastning etter drift er under avkastningskravet.' : null,
    cashDecision?.status === 'breached' ? 'Kontantstrømmen er negativ.' : null,
  ].filter(issue => issue !== null)
  const financeReady = yieldDecision !== null && cashDecision !== null && !partialCosts
  const financeMessage = pending ? 'Oppdaterer finansieringen …' : !financeReady ? 'Økonomien kan vurderes når tallgrunnlaget er komplett.'
    : fails.length ? fails.join(' ') : 'Økonomien møter avkastningskravet og gir kontantstrøm på minst 0 kr.'
  if (pending && reportIssues.length === 0 && missing.length === 0) {
    return { recommendation: 'Oppdaterer førstevurderingen …', reasons: [], financeMessage }
  }
  if (reportIssues.length || missing.length || !financeReady) {
    return { recommendation: 'Innhent mer informasjon', reasons: [...reportIssues, ...missing], financeMessage }
  }
  return fails.length
    ? { recommendation: 'Forkast', reasons: [], financeMessage }
    : { recommendation: 'Gå videre', reasons: ['Undersøk eiendommen og originalkildene nærmere før du tar en beslutning.'], financeMessage }
}
