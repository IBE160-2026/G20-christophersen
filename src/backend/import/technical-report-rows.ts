import { createHash } from 'node:crypto'
import type { DocumentImport } from '../../contracts/document-import.ts'
import type { ImportBasis } from './local-plan.ts'
import { technicalLines, technicalSource } from './technical-summary.ts'

const reportTitle = 'EIERSKIFTERAPPORT'
const subtitle = 'TILSTANDSRAPPORT'
const observation = /^OBSERVASJON(?: \(FORTS\.\))?$/iu
const observationEnd = /^(?:ÅRSAK|RISIKO|KONSEKVENS|ANBEFALT TILTAK)$/iu
const findingHeading = /^(?:\d{1,2}\. )?(.{1,190}?)\s+TG([23])\s+[-–—]\s+(Vesentlige|Store) avvik$/iu

function reportPage(page: ImportBasis['pages'][number]) {
  if (page.status !== 'readable') return null
  const lines = technicalLines(page.text, page.pdfPage)
  if (lines[0]?.text.trim().toUpperCase() !== reportTitle || lines[1]?.text.trim().toUpperCase() !== subtitle) return null
  const footerIndex = lines.findLastIndex(line => /^Side \d{1,3} av \d{1,3}$/iu.test(line.text.trim()))
  if (footerIndex < 2 || lines.slice(footerIndex + 1).some(line => !/^\d{1,3}$/u.test(line.text.trim()))) return null
  const [, numberText, totalText] = /^Side (\d+) av (\d+)$/iu.exec(lines[footerIndex]!.text.trim())!
  const number = Number(numberText), total = Number(totalText)
  if (number < 1 || number > total || total > 200) return null
  return { lines, footerIndex, number, total, raster: page.rasterUnprocessed }
}

type ReportPage = NonNullable<ReturnType<typeof reportPage>>

function follows(earlier: ReportPage | null | undefined, later: ReportPage | null | undefined) {
  return earlier && later && later.number === earlier.number + 1 && later.total === earlier.total
}

function observationBlock(report: ReportPage, index: number, next: ReportPage | null | undefined) {
  const first = report.lines[index]
  if (!first || !observation.test(first.text.trim())) return null
  const end = report.lines.findIndex((line, lineIndex) => lineIndex > index && lineIndex < report.footerIndex && observationEnd.test(line.text.trim()))
  const body = report.lines.slice(index + 1, end >= 0 ? end : report.footerIndex)
  let continuation: ReturnType<typeof technicalLines> = []
  if (end < 0) {
    if (!next || !follows(report, next)) return null
    const nextHeading = next.lines[2]?.text.trim() ?? ''
    if (!observationEnd.test(nextHeading)) {
      if (report.raster || next.raster || !/^OBSERVASJON \(FORTS\.\)$/iu.test(nextHeading)) return null
      const nextEnd = next.lines.findIndex((line, lineIndex) => lineIndex > 2 && lineIndex < next.footerIndex && observationEnd.test(line.text.trim()))
      if (nextEnd < 4) return null
      continuation = next.lines.slice(2, nextEnd)
    }
  }
  const last = body.at(-1)
  const combined = [...body, ...continuation]
  if (!last || combined.some(line => /^(?:OBSERVASJON$|\d+\.\s|.*\bTG\d\s+[-–—]\s+.*avvik$)/iu.test(line.text.trim()))) return null
  const description = combined.filter(line => !observation.test(line.text.trim())).map(line => line.text.trim()).join('\n')
  return /\p{L}/u.test(description) && /[.!?]$/u.test(description) ? { first, last, description, continuation } : null
}

function sectionHeading(report: ReportPage, before: number) {
  return report.lines.slice(2, before).findLast((line, index) => /^\d{1,2}\.\s+\p{L}.{1,170}$/u.test(line.text.trim())
    && /^Beskrivelse(?:\s+[-–—]\s+.+)?$/iu.test(report.lines[index + 3]?.text.trim() ?? ''))
}

/** Reads explicit grades in numbered Eierskifterapport detail blocks. */
export function extractReportRows(basis: ImportBasis): DocumentImport['technical']['findings'] {
  const reports = basis.pages.map(reportPage)
  const findings: DocumentImport['technical']['findings'] = []
  for (const [pageIndex, report] of reports.entries()) {
    if (!report) continue
    const next = reports[pageIndex + 1], previous = reports[pageIndex - 1]
    for (let index = 2; index < report.footerIndex && findings.length < 200; index++) {
      const line = report.lines[index]!
      const match = findingHeading.exec(line.text.trim())
      if (!match || (match[2] === '3') !== (match[3]!.toLowerCase() === 'store')) continue
      const explicitGrade = /\s+\(TG([0-3])\)$/iu.exec(match[1]!)
      if (explicitGrade && explicitGrade[1] !== match[2]) continue
      const title = match[1]!.replace(/\s+\(TG[23]\)$/iu, '')
      if (!/^\p{L}/u.test(title) || /^(?:TG|Tilstandsgrad)\b/iu.test(title)) continue
      let context = /^Registrering$/iu.test(title) ? sectionHeading(report, index) : undefined
      if (!context && /^Registrering$/iu.test(title) && index === 2 && previous && !previous.raster && !report.raster && follows(previous, report)) {
        context = sectionHeading(previous, previous.footerIndex)
      }
      if (/^Registrering$/iu.test(title) && !context) continue
      const component = context ? context.text.trim().replace(/^\d+\.\s+/u, '') : title
      const continued = index + 1 === report.footerIndex && next && !report.raster && !next.raster && follows(report, next)
      const block = continued ? observationBlock(next, 2, reports[pageIndex + 2]) : observationBlock(report, index + 1, next)
      if (!block || block.description.length > 2000 || block.last.end - (continued ? block.first.start : line.start) > 2000) continue
      const sources = continued
        ? [technicalSource(basis, line, line.end), technicalSource(basis, block.first, block.last.end)]
        : [technicalSource(basis, line, block.last.end)]
      const firstContinued = block.continuation[0], lastContinued = block.continuation.at(-1)
      if (firstContinued && lastContinued) {
        if (lastContinued.end - firstContinued.start > 2000) continue
        sources.push(technicalSource(basis, firstContinued, lastContinued.end))
      }
      if (context) sources.push(technicalSource(basis, context, context.end))
      const findingId = 'local-report-row-' + createHash('sha256').update(`${basis.hash}:${line.page}:${line.start}`).digest('hex').slice(0, 24)
      const grade = match[2] === '3' ? 'TG3' : 'TG2'
      const source = { documentName: basis.name, reportHash: basis.hash, pdfPage: line.page }
      findings.push({ kind: 'checkable', findingId, conditionId: findingId, component, description: block.description, grade, sources, source,
        original: { findingId, description: block.description, grade, source, uncertainties: [] } })
    }
  }
  return findings
}
