import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { DocumentImportSchema } from '../../src/contracts/document-import.ts'
import { RentEstimateSchema } from '../../src/contracts/rent-estimate.ts'
import oracle from '../fixtures/sales-prospectus/extended-expected.json' with { type: 'json' }
const fixture=(name:string)=>fileURLToPath(new URL(`../fixtures/sales-prospectus/${name}`,import.meta.url))
const sensorExample = (name: string) => fileURLToPath(new URL(`../../examples/salgsoppgave/${name}`, import.meta.url))
async function importProspectus(page:Page,name='mixed-12.pdf'){
  await page.goto('/'); await page.getByTestId('open-financial-basis').click()
  await expect(page.locator('#value-L')).toHaveValue('')
  await page.locator('#import-file-prospectus').setInputFiles(fixture(name))
  await expect(page.locator('#value-P')).toHaveValue('3200000')
  await expect(page.locator('#status-P')).toContainText('Ubekreftet')
}
async function showFinancialMetadata(page: Page, field: string) {
  const details = page.locator('.financial-row').filter({ has: page.locator(`#value-${field}`) }).locator('details.control-field-details')
  if (await details.count() && await details.getAttribute('open') === null) await details.locator('summary').click()
}

async function values(page:Page,key:'go'|'reject'|'missing',overrides:Partial<Record<'L'|'D'|'J'|'Ymin',string>>={}){
  const data={...oracle.screening[key],...overrides}
  for(const field of ['P','L','D','J','Ymin'] as const){
    if(field!=='P')await page.locator(`#value-${field}`).fill(data[field as 'L'|'D'|'J'|'Ymin'])
    await showFinancialMetadata(page, field)
    await page.locator(`#source-kind-${field}`).selectOption('assumption');await page.locator(`#source-${field}`).fill(`Kontrollert syntetisk ${field}`)
  }
  for(const field of ['L','D','J']){await page.locator(`#period-${field}`).selectOption('year');await page.locator(`#year-${field}`).fill('2026')}
  await page.locator('#rent-nature-L').selectOption('expected')
  await page.locator('#confirm-financial').click()
  if (await page.locator('#next-step').count()) await page.locator('#next-step').click()
}
async function control(page:Page,key:'go'|'reject'|'missing'){
  await page.locator('#import-identity-check').check();await page.locator('#import-area-check').check()
  const next = page.getByRole('button', {name:'Gå til Kontroller funn', exact:true})
  if (await next.count()) await next.click()
  await expect(page.locator('#findings-title')).toBeVisible()
  for(const row of await page.locator('.finding-list > li').all()){
    await row.locator('.finding-select').click();await row.getByRole('button',{name:'Bekreft',exact:true}).click()
    if((await row.locator('.finding-select').innerText()).startsWith('TG3')){
      await page.getByLabel('TG3-status for gjeldende forhold').selectOption(key==='missing'?'unresolved':'resolved')
      if(key!=='missing'){
        await page.getByLabel('Kort begrunnelse for TG3-avklaring').fill('Fiktiv lekkasje er kontrollert; tilstrekkelig avklart for førstevurdering.')
        await page.getByLabel('Konkret eksternt avklaringsgrunnlag').fill('Fiktiv fagkyndig testreferanse 2026-10-28 for dette takforholdet.')
      }
    }
  }
  await page.getByRole('button',{name:'Bekreft gjeldende liste',exact:true}).click()
  await page.getByRole('button',{name:'Beregn og vis resultat',exact:true}).click()
}
async function startOverviewScreening(page: Page) {
  await page.goto('/')
  await page.locator('#import-file-prospectus').setInputFiles(fixture('mixed-12.pdf'))
  await expect(page.locator('.hero')).toContainText('Dokumentuttrekk klart.')
  const assessment = page.locator('.assessment-strip')
  await expect(assessment.getByRole('heading')).toHaveText('Innhent mer informasjon')
  await assessment.getByRole('button', { name: 'Kontroller grunnlaget for screening ↗' }).click()
  await expect(page.getByRole('heading', { name: 'Bak tallene', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'Kjøpspris med fellesgjeld', exact: true })).toHaveValue('3200000')
  await expect(page.getByRole('heading', { name: 'Tilstandsrapport og funn' })).toBeAttached()
  await expect(page.getByRole('heading', { name: 'Kontrollert vurdering' })).toBeAttached()
}

const backToOverview = (page: Page) => page.getByRole('button', { name: '← Tilbake til investeringsoversikten' }).click()

async function openEconomySource(page: Page, field: string, originalPage: number) {
  const economy = page.locator('.document-economy')
  await economy.getByText('Beløp og kildegrunnlag.', { exact: true }).click()
  const source = economy.getByText(`Kilder for ${field}`, { exact: true })
  await source.click()
  await source.locator('..').locator('.document-economy-source').filter({ hasText: `fysisk PDF-side ${originalPage}` })
    .getByRole('button', { name: 'Åpne originalside ↗' }).first().click()
  await expect(page.locator(`[data-pdf-page="${originalPage}"]`)).toBeVisible()
  await page.keyboard.press('Escape')
}
for (const key of ['go', 'reject', 'missing'] as const) test(`SO-AC1/11/14/15: faktisk offline import og kontroll til ${oracle.screening[key].recommendation}`, async ({ page }, info) => {
  const calls: string[] = []
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().includes('/api/')) calls.push(new URL(request.url()).pathname)
  })
  await page.route('https://**', route => route.abort())
  await startOverviewScreening(page)
  await values(page, key)
  await control(page, key)
  await expect(page.locator('#recommendation-title')).toHaveText(oracle.screening[key].recommendation)
  await expect(page.locator('.control-heading')).toContainText('Offline · lokalt dokumentuttrekk')
  await expect(page.locator('.recommendation')).toContainText('Du tar selv investeringsbeslutningen.')
  await expect(page.locator('.result-triggers')).toContainText(key === 'missing' ? 'TG3' : /nettoyield/i)
  expect(calls.filter(path => path !== '/api/rent-estimate')).toEqual(['/api/document-import'])
  await info.attach(`salgsoppgave-${key}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  await backToOverview(page)
  await expect(page.locator('.assessment-strip').getByRole('button', { name: /Kontrollert vurdering:/ })).toContainText(oracle.screening[key].recommendation)
  if (key === 'go') {
    await expect(page.locator('.assessment-strip').getByRole('heading')).toHaveText('Gå videre')
    await page.locator('#scenario-rate').fill('20')
    await expect(page.locator('.assessment-strip').getByRole('heading')).toHaveText('Forkast')
    await expect(page.getByTestId('scenario-screening-finance')).toContainText('Kontantstrømmen er negativ')
    await page.locator('#scenario-rate').fill('6')
    await expect(page.locator('.assessment-strip').getByRole('heading')).toHaveText('Gå videre')
  }
})

test('ukjent leie stopper kontrollert screening etter faktisk salgsoppgaveimport', async ({ page }) => {
  await startOverviewScreening(page)
  await expect(page.locator('#value-L')).toHaveValue('')
  await page.locator('#confirm-financial').click()
  await expect(page.locator('.local-deficiencies').getByRole('heading')).toHaveText('Innhent mer informasjon')
  await expect(page.locator('.local-deficiencies')).toContainText(/leie/i)
  await expect(page.locator('#next-step')).toHaveCount(0)
  await backToOverview(page)
  await expect(page.locator('.assessment-strip').getByRole('heading')).toHaveText('Innhent mer informasjon')
})

test('likhet med tersklene består; ny bekreftet leie eller gjeldsbetaling gir økonomisk avslag', async ({ page }) => {
  await startOverviewScreening(page)
  await values(page, 'go', { L: '284000', J: '224000' })
  await control(page, 'go')
  await expect(page.locator('#recommendation-title')).toHaveText('Gå videre')
  await page.getByText('Beregningsgrunnlag og rapportkilder', { exact: true }).click()
  await expect(page.locator('.financial-metric').nth(2)).toContainText('7,000 %')
  await expect(page.locator('.financial-metric').nth(3)).toContainText('0 kr/år')
  for (const change of [{ L: '283999', J: '224000' }, { L: '284000', J: '224001' }]) {
    await backToOverview(page)
    await page.getByTestId('open-financial-basis').click()
    await page.locator('.control-section > summary').click()
    await page.locator('#value-L').fill(change.L)
    await page.locator('#value-J').fill(change.J)
    await backToOverview(page)
    await expect(page.getByRole('button', { name: 'Se tidligere kontrollert vurdering ↗' })).toBeVisible()
    await page.getByRole('button', { name: 'Kontroller grunnlaget for screening ↗' }).click()
    await page.locator('#confirm-financial').click()
    await page.getByRole('button', { name: 'Beregn og vis resultat', exact: true }).click()
    await expect(page.locator('#recommendation-title')).toHaveText('Forkast')
    await expect(page.locator('.result-triggers')).toContainText(change.L === '283999' ? 'uavrundet grunnlag' : 'Nullgrense: 0 kr/år')
  }
})

test('SO-AC5/6: økonomikilde og fysisk10/trykt6 åpnes i riktig original; to bad og ett tak består',async({page})=>{
  await importProspectus(page)
  const first=page.locator('details.listing-field').first();await first.locator('summary').click()
  await page.getByRole('button',{name:'Vis originalkilde for Prisantydning (dokumentets prisgrunnlag)',exact:true}).click()
  await expect(page.locator('[data-pdf-page="1"]')).toBeVisible()
  await page.getByRole('button',{name:'Lukk originalvisning'}).click()
  await values(page,'go')
  await page.locator('#import-identity-check').check();await page.locator('#import-area-check').check()
  await page.getByRole('button',{name:'Gå til Kontroller funn',exact:true}).click()
  await expect(page.locator('.finding-list > li')).toHaveCount(3)
  await page.getByRole('button',{name:'TG3 · Alvorlig lekkasje i tak',exact:true}).click()
  await expect(page.locator('[data-pdf-page="10"]')).toBeVisible()
  await expect(page.locator('.finding-list')).toContainText('trykt side 6')
  await page.getByRole('button',{name:'Vis kildebelegg 2',exact:true}).click()
  await expect(page.locator('[data-pdf-page="2"]')).toBeVisible()
})
test('SO-AC4/12: faktisk PDF-vedlegg ber om separat fil; rapportbytte bevarer økonomi og åpner separat fysisk3',async({page})=>{
  await importProspectus(page,'attached-report-6.pdf');await expect(page.getByText(/Ubehandlet vedlegg: tilstandsrapport.pdf/)).toBeVisible()
  await values(page,'go')
  await expect(page.locator('#import-area-check')).toBeDisabled()
  await page.locator('#import-file-report').setInputFiles(fixture('separate-report-4.pdf'))
  await expect(page.getByText(/Foreslått rapportområde: separate-report-4.pdf, fysiske PDF-sider 1–4/)).toBeVisible()
  await page.locator('#import-identity-check').check();await page.locator('#import-area-check').check()
  await page.getByRole('button',{name:'Gå til Kontroller funn',exact:true}).click()
  await page.getByRole('button',{name:'TG3 · Alvorlig lekkasje i tak',exact:true}).click()
  await expect(page.locator('[data-pdf-page="3"]')).toBeVisible();await expect(page.locator('.pdf-identity')).toContainText('separate-report-4.pdf')
  await page.getByRole('button',{name:'Tilbake til Tallgrunnlag',exact:true}).click()
  await expect(page.locator('#value-L')).toHaveValue('400000');await expect(page.locator('#value-P')).toHaveValue('3200000')
})
test('SO-AC3/4: raster med digital bunntekst og uklare rapporter kan ikke få komplett kontroll',async({page})=>{
  await importProspectus(page,'raster-footer-12.pdf');await values(page,'go')
  await expect(page.locator('#import-area-check')).toBeDisabled()
  await expect(page.getByText(/Rapportområdet har uleste sider/).first()).toBeVisible()
})
test('SO-AC12: sammehash gjenbruk og nyhash tømmer manuell økonomi/finansiering',async({page})=>{
  let calls=0;page.on('request',request=>{if(request.url().endsWith('/api/document-import'))calls++})
  await importProspectus(page);await page.locator('#value-L').fill('123456')
  await page.locator('#import-file-prospectus').setInputFiles(fixture('mixed-12.pdf'))
  await expect(page.locator('#value-L')).toHaveValue('123456');expect(calls).toBe(1)
  await page.locator('#import-file-prospectus').setInputFiles(fixture('missing-report-6.pdf'))
  await expect(page.locator('#value-L')).toHaveValue('');await expect(page.locator('#value-Ymin')).toHaveValue('')
  await expect(page.locator('#import-equity')).toHaveValue('');expect(calls).toBe(2)
})

test('SO-AC9/11: kontrollert dokumentøkonomi og delt slider/finansiering fyller P/D/J uten manuell overføring',async({page},info)=>{
  await importProspectus(page)
  for(const field of await page.locator('details.listing-field').all()){
    await field.locator('summary').click()
    await field.getByRole('checkbox').check()
  }
  await page.getByLabel('Jeg har kontrollert at alle eierbetalte driftskostnader er med og avklart inkludering og gjeldsdeler.').check()
  await page.locator('#import-equity').fill('1000000')
  await page.locator('#import-equity-range').focus();await page.locator('#import-equity-range').press('Home')
  await expect(page.locator('#import-equity')).toHaveValue(oracle.financingPath.equity)
  await page.locator('#import-finance-annualInterest').fill(oracle.financingPath.annualInterest)
  await page.locator('#import-finance-months').fill(oracle.financingPath.months)
  await page.locator('#import-finance-year').fill(oracle.financingPath.year)
  await page.getByRole('button',{name:'Bruk kontrollert dokumentgrunnlag og finansiering',exact:true}).click()
  await expect(page.locator('#value-P')).toHaveValue(oracle.financingPath.P)
  await expect(page.locator('#value-D')).toHaveValue(oracle.financingPath.D)
  await expect(page.locator('#value-J')).toHaveValue(oracle.financingPath.J)
  await expect(page.locator('#source-kind-J')).toHaveValue('assumption')
  await expect(page.locator('#status-P')).toContainText('Ubekreftet')
  for(const field of ['L','Ymin'] as const){
    await page.locator(`#value-${field}`).fill(field==='L'?'400000':'7')
    await showFinancialMetadata(page, field)
    await page.locator(`#source-kind-${field}`).selectOption('assumption');await page.locator(`#source-${field}`).fill(`Nødvendig brukerforutsetning ${field}`)
  }
  await page.locator('#period-L').selectOption('year');await page.locator('#year-L').fill('2026');await page.locator('#rent-nature-L').selectOption('expected')
  await page.locator('#confirm-financial').click()
  if (await page.locator('#next-step').count()) await page.locator('#next-step').click();await control(page,'go')
  await expect(page.locator('#recommendation-title')).toHaveText('Gå videre')
  await page.screenshot({path:info.outputPath('dokument-finansiering-resultat.png'),fullPage:true})
})

test('salgsoppgavens hovedinngang og selektivt 200-sidersgrunnlag er synlig uten intern kildeinformasjon i hovedtekst',async({page},info)=>{
  await page.goto('/'); await page.getByTestId('open-financial-basis').click()
  await page.screenshot({path:info.outputPath('salgsoppgave-hovedinngang.png'),fullPage:true})
  await page.locator('#import-file-prospectus').setInputFiles(fixture('bounded-200.pdf'))
  await expect(page.locator('#value-P')).toHaveValue('3200000')
  await expect(page.getByText('Ikke valgt i kombinert uttrekksgrunnlag:',{exact:false})).toBeVisible()
  await page.screenshot({path:info.outputPath('salgsoppgave-bounded200.png'),fullPage:true})
})
test('review: kontrollbelegg åpner riktig original og separat rapport kan gjenopprettes lokalt uten ny POST',async({page})=>{
  let posts=0;page.on('request',request=>{if(request.method()==='POST'&&request.url().endsWith('/api/document-import'))posts++})
  await importProspectus(page,'bounded-200.pdf');await values(page,'go')
  await page.getByRole('button',{name:'Vis kilde for rapportgrense 1 (2)',exact:true}).click()
  await expect(page.locator('[data-pdf-page="12"]')).toBeVisible()
  await expect(page.locator('.pdf-identity')).toContainText('bounded-200.pdf')
  await page.getByRole('button',{name:'Vis kilde for eiendomsidentitet 1 (1)',exact:true}).click()
  await expect(page.locator('[data-pdf-page="1"]')).toBeVisible()
  await page.locator('#import-file-report').setInputFiles(fixture('wrong-property-report-4.pdf'))
  const separate=page.getByText('Bevart identitetsgrunnlag: wrong-property-report-4.pdf',{exact:true}).locator('..')
  await separate.getByRole('button',{name:'Vis kilde for eiendomsidentitet 1 (1)',exact:true}).click()
  await expect(page.locator('[data-pdf-page="1"]')).toBeVisible()
  await expect(page.locator('.pdf-identity')).toContainText('wrong-property-report-4.pdf')
  await page.getByRole('button',{name:'Bruk integrert rapport igjen',exact:true}).click()
  await expect(page.getByText('Foreslått rapportområde: bounded-200.pdf, fysiske PDF-sider 5–12 (entydig forslag).',{exact:true})).toBeVisible()
  await expect(page.locator('#import-identity-check')).not.toBeChecked()
  await expect(page.locator('#import-area-check')).not.toBeChecked()
  await expect(page.getByRole('button',{name:'Bruk integrert rapport igjen',exact:true})).toHaveCount(0)
  expect(posts).toBe(2)
})

test('code-first: ukjent PDF gir lokal økonomi, synlig rest/kostnad og uoverstyrbar rapportport; samme hash gjenbrukes',async({page},info)=>{
  const {codeFirstPdf}=await import('../helpers/code-first-pdf.ts')
  const {default:codeFirstOracle}=await import('../fixtures/sales-prospectus/code-first-oracle.json',{with:{type:'json'}})
  const buffer=codeFirstPdf(codeFirstOracle.pages)
  let posts=0;page.on('request',request=>{if(request.method()==='POST'&&request.url().endsWith('/api/document-import'))posts++})
  await page.goto('/'); await page.getByTestId('open-financial-basis').click()
  await page.locator('#import-file-prospectus').setInputFiles({name:'independent-code-first.pdf',mimeType:'application/pdf',buffer})
  await expect(page.locator('.app-header .meta')).toHaveText('Offline · lokalt dokumentuttrekk')
  await expect(page.locator('#value-P')).toHaveValue('3200000')
  await expect(page.getByRole('region',{name:'Kostnad og semantisk rest'})).toContainText('Samlet analyseramme: USD 0,20')
  await expect(page.getByRole('region',{name:'Kostnad og semantisk rest'})).toContainText('Semantisk behandling er sperret eller ufullført')
  await page.locator('#value-L').fill('123456')
  await page.locator('#import-file-prospectus').setInputFiles({name:'renamed-code-first.pdf',mimeType:'application/pdf',buffer})
  await expect(page.locator('#value-L')).toHaveValue('123456');expect(posts).toBe(1)
  await expect(page.getByText('Dokumentidentitet: independent-code-first.pdf',{exact:true})).toBeVisible()
  await values(page,'go')
  await expect(page.locator('#import-area-check')).toBeDisabled()
  await expect(page.getByText('Rapportdekning: Ufullstendig.',{exact:false}).first()).toBeVisible()
  await info.attach('code-first-generic-blocked',{body:await page.screenshot({path:info.outputPath('code-first-generic-blocked.png'),fullPage:true}),contentType:'image/png'})
})

test('Fjordgløttvegen gir Gå videre og Forkast med samme leie, drift og rapportgrunnlag', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  const posts: string[] = []
  const external: string[] = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.origin === origin && request.method() === 'POST') posts.push(url.pathname)
  })
  await page.route(/^https?:/, route => {
    if (new URL(route.request().url()).origin === origin) return route.continue()
    external.push(route.request().url())
    return route.abort()
  })
  await page.goto('/')
  const pendingImport = page.waitForResponse(response => response.url().endsWith('/api/document-import') && response.request().method() === 'POST')
  await page.locator('#import-file-prospectus').setInputFiles(sensorExample('fjordglottvegen-14.pdf'))
  const response = await pendingImport
  expect(response.ok()).toBe(true)
  const outcome = DocumentImportSchema.parse((await response.json()).outcome)
  expect(outcome.coverage.technical.status).toBe('complete')
  expect(outcome.sections.map(({ startPage, endPage, certainty }) => [startPage, endPage, certainty])).toEqual([[6, 11, 'certain']])
  expect(outcome.economy.ownership).toBe('eierseksjon')
  for (const [id, amount, sourcePage] of [
    ['price', '2450000', 2], ['sharedDebt', '0', 4], ['documentTax', '61250', 4],
    ['purchaseCosts', '62340', 4], ['totalPrice', '2512340', 2], ['commonCosts', '2700', 4],
  ] as const) {
    const field = outcome.economy.fields.find(item => item.id === id)
    expect(field).toMatchObject({ status: 'available', amount })
    expect(field?.sources.map(source => source.pdfPage)).toContain(sourcePage)
  }
  expect(outcome.technical.findings.map(({ grade, component, sources: [source] }) => [grade, component, source?.pdfPage, source?.printedPage])).toEqual([
    ['TG2', 'Kjøkkeninnredning', 9, '4'], ['TG2', 'Vinduer i stue', 10, '5'],
  ])
  await expect(page.locator('#assessment-heading')).toHaveText('Innhent mer informasjon')
  await openEconomySource(page, 'dokumentavgift', 4)
  await page.getByRole('button', { name: 'Se alle funn og kilder ↗' }).click()
  const rental = page.getByRole('dialog').locator('.risk-finding').filter({ hasText: 'Korttidsutleie: inntil 60 døgn' })
  await rental.locator('summary').click()
  await rental.getByRole('button', { name: /Se originalkilde/ }).click()
  await expect(page.locator('[data-pdf-page="5"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Juster leie og drift ↗' }).click()
  await page.getByLabel('Forventet leie per år (kr)', { exact: true }).fill('186000')
  await page.getByLabel('Samlet eierbetalt drift per år (kr)', { exact: true }).fill('36000')
  await page.getByLabel('År for forutsetningene').fill('2026')
  await page.getByRole('button', { name: 'Bruk som ubekreftede forutsetninger' }).click()
  await page.locator('#scenario-equity').fill('1000000')
  await page.locator('#scenario-rate').fill('5,5')
  await page.locator('#scenario-years').fill('25')
  await page.locator('#scenario-minimum-yield').fill('6')
  await expect(page.getByTestId('scenario-gross')).toContainText('7,59')
  await expect(page.getByTestId('scenario-net')).toContainText('6,12')
  await expect(page.getByTestId('scenario-cash')).toContainText('3 213')
  await expect(page.locator('#assessment-heading')).toHaveText('Gå videre')
  await expect(page.getByTestId('scenario-screening-finance')).toContainText('møter avkastningskravet')

  await page.locator('#scenario-minimum-yield').fill('7')
  await expect(page.getByTestId('scenario-cash')).toContainText('3 213')
  await expect(page.locator('#assessment-heading')).toHaveText('Forkast')
  await expect(page.getByTestId('scenario-screening-finance')).toContainText('under avkastningskravet')
  await page.locator('#scenario-minimum-yield').fill('6')
  await page.locator('#scenario-rate').fill('12')
  await expect(page.getByTestId('scenario-cash')).toContainText('−3 428')
  await expect(page.getByTestId('scenario-net')).toContainText('6,12')
  await expect(page.locator('#assessment-heading')).toHaveText('Forkast')
  await expect(page.getByTestId('scenario-screening-finance')).toContainText('Kontantstrømmen er negativ')
  await page.locator('#scenario-rate').fill('5,5')
  await expect(page.getByTestId('scenario-cash')).toContainText('3 213')
  await expect(page.locator('#assessment-heading')).toHaveText('Gå videre')

  await page.getByRole('button', { name: 'Kontroller grunnlaget for screening ↗' }).click()
  await page.getByRole('button', { name: 'Kopier tall fra investeringsoversikten' }).click()
  await expect(page.locator('#value-P')).toHaveValue('2450000')
  await expect(page.locator('#value-L')).toHaveValue('186000')
  await expect(page.locator('#value-D')).toHaveValue('36000')
  await expect(page.locator('#value-J')).toHaveValue('111445.08')
  await expect(page.locator('#value-Ymin')).toHaveValue('6')
  await page.locator('#confirm-financial').click()
  await page.locator('#import-identity-check').check()
  await page.locator('#import-area-check').check()
  const rows = page.locator('.finding-list > li')
  await expect(rows).toHaveCount(2)
  for (const [index, originalPage] of [9, 10].entries()) {
    const row = rows.nth(index)
    await row.locator('.finding-select').click()
    await expect(page.locator(`[data-pdf-page="${originalPage}"]`)).toBeVisible()
    await row.getByRole('button', { name: 'Bekreft', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Bekreft gjeldende liste', exact: true }).click()
  await page.getByRole('button', { name: 'Beregn og vis resultat', exact: true }).click()
  await expect(page.locator('#recommendation-title')).toHaveText('Gå videre')
  await expect(page.locator('.recommendation > .meta')).toHaveText('Kontrollert vurdering · Prioritet 3')
  await expect(page.locator('.result-triggers')).toContainText(/nettoyield/i)
  await page.getByRole('button', { name: 'Endre tallgrunnlag' }).click()
  await page.locator('#value-Ymin').fill('7')
  await page.locator('#confirm-financial').click()
  await page.getByRole('button', { name: 'Beregn og vis resultat', exact: true }).click()
  await expect(page.locator('#recommendation-title')).toHaveText('Forkast')
  await expect(page.locator('.recommendation > .meta')).toHaveText('Kontrollert vurdering · Prioritet 2')
  await expect(page.locator('.result-triggers')).toContainText('Nettoyield: 6,122 % · Ditt avkastningskrav: 7 %')
  expect(external).toEqual([])
  expect(posts.filter(path => path !== '/api/rent-estimate')).toEqual(['/api/document-import'])
})

test('samme filnavn med andre PDF-bytes får ordinær ufullstendig rapportdekning', async ({ page }) => {
  const name = 'fjordglottvegen-14.pdf'
  const changed = Buffer.concat([await readFile(sensorExample(name)), Buffer.from('\n')])
  await page.goto('/')
  const pending = page.waitForResponse(response => response.url().endsWith('/api/document-import') && response.request().method() === 'POST')
  await page.locator('#import-file-prospectus').setInputFiles({ name, mimeType: 'application/pdf', buffer: changed })
  const response = await pending
  expect(response.ok()).toBe(true)
  const outcome = DocumentImportSchema.parse((await response.json()).outcome)
  expect(outcome.economy.fields.find(field => field.id === 'price')?.amount).toBe('2450000')
  expect(outcome.coverage.technical.status).toBe('incomplete')
  await expect(page.locator('#assessment-heading')).toHaveText('Innhent mer informasjon')
})

test('Rognlysvingen viser Innhent mer informasjon, juridiske funn og uavklart TG3', async ({ page, baseURL }, info) => {
  const origin = new URL(baseURL!).origin
  const posts: string[] = []
  const external: string[] = []
  page.on('request', request => {
    if (request.method() === 'POST') posts.push(new URL(request.url()).pathname)
  })
  await page.route(/^https?:/, route => {
    if (new URL(route.request().url()).origin === origin) return route.continue()
    external.push(route.request().url())
    return route.abort()
  })
  await page.goto('/')
  const config = await (await page.request.get(`${baseURL}/api/document-import-config`)).json()
  expect(config.liveEnabled).toBe(false)
  const importing = page.waitForResponse(response => response.url().endsWith('/api/document-import') && response.request().method() === 'POST')
  const estimating = page.waitForResponse(response => response.url().endsWith('/api/rent-estimate') && response.request().method() === 'POST')
  const startedAt = performance.now()
  await page.locator('#import-file-prospectus').setInputFiles(sensorExample('rognlysvingen-24b.pdf'))
  const response = await importing
  expect(response.ok()).toBe(true)
  const outcome = DocumentImportSchema.parse((await response.json()).outcome)
  await info.attach('importtid', { body: `${((performance.now() - startedAt) / 1000).toFixed(2)} s`, contentType: 'text/plain' })
  expect(outcome.pageCount).toBe(100)
  for (const [id, amount, sourcePage] of [
    ['price', '3550000', 3], ['sharedDebt', '240000', 3], ['purchaseCosts', '1090', 11],
    ['totalPrice', '3791090', 11], ['commonCosts', '5440', 12], ['sharedDebtPayment', '1440', 12],
  ] as const) {
    const field = outcome.economy.fields.find(item => item.id === id)
    expect(field).toMatchObject({ status: 'available', amount })
    expect(field?.sources.map(source => source.pdfPage)).toContain(sourcePage)
  }
  expect(outcome.economy.fields.find(field => field.id === 'commonCosts')).toMatchObject({ includedIn: '', debtPart: '1440' })
  expect(outcome.economy.fields.find(field => field.id === 'sharedDebtPayment')).toMatchObject({ includedIn: 'commonCosts', debtPart: '1440' })
  expect(outcome.sections.map(({ startPage, endPage }) => [startPage, endPage])).toEqual([[25, 66]])
  expect(outcome.coverage.technical.status).toBe('incomplete')
  expect(outcome.coverage.technical.unreadPages).toEqual(expect.arrayContaining([99, 100]))
  expect(outcome.pages[35]?.text).toContain('180 000–280 000 kr')
  const graded = outcome.technical.findings.map(({ grade, component, source }) => [grade, component, source.pdfPage])
  expect(graded).toEqual([
    ['TG2', 'Vinduer i stue', 26],
    ['TG2', 'Kjøkkeninnredning', 32],
    ['TG3', 'Bad - gulv og sluk', 36],
    ['TG2', 'Bad - ventilasjon', 40],
    ['TG2', 'Vannrør', 42],
    ['TG2', 'Ventilasjon i oppholdsrom', 48],
    ['TG2', 'Balkong - rekkverk', 50],
    ['TG2', 'Bod i kjeller', 56],
    ['TG2', 'Yttertak - loftsluke og lufting', 62],
  ])
  expect(outcome.propertyRisk?.legal.findings.map(finding => [finding.category, finding.sources[0].pdfPage])).toEqual(expect.arrayContaining([
    ['rental-restriction', 15], ['use-approval', 15],
  ]))
  const estimate = RentEstimateSchema.parse(await (await estimating).json())
  expect(estimate).toMatchObject({ monthly: '18300', annual: '219600', statisticsYear: '2025',
    published: { selectedReferenceId: 'hybel-q3-2026-oslo-3' } })
  await expect(page.locator('#scenario-rent-monthly')).toHaveValue('18300')
  await expect(page.getByTestId('rent-published-monthly')).toContainText('20 382')
  await expect(page.getByTestId('scenario-gross')).toContainText('5,79')
  await expect(page.getByRole('img', { name: /Boligfoto fra forsiden av rognlysvingen-24b.pdf/ })).toBeVisible()
  await expect(page.getByText('Kjente årlige kostnader', { exact: true }).locator('..')).toContainText('48 000 kr')
  await expect(page.getByTestId('scenario-net')).toContainText('4,53')
  await expect(page.getByTestId('scenario-net').locator('..')).toContainText('Foreløpig · kun dokumentert delsum')
  await expect(page.locator('#assessment-heading')).toHaveText('Innhent mer informasjon')
  await expect(page.locator('.assessment-strip')).toContainText('Tilstandsrapporten er ufullstendig')
  await expect(page.locator('.assessment-strip')).toContainText('Uavklart TG3')
  await openEconomySource(page, 'betaling av fellesgjeld', 12)
  await info.attach('investeringsoversikt', { body: await page.screenshot({ path: info.outputPath('investeringsoversikt.png'), fullPage: true }), contentType: 'image/png' })
  await page.getByRole('button', { name: 'Se alle funn og kilder ↗' }).click()
  const condition = page.getByRole('dialog').locator('.risk-finding').filter({ hasText: 'Bad - gulv og sluk' }).filter({ hasText: 'TG3' }).first()
  await condition.locator('summary').click()
  await condition.locator('.risk-source').filter({ hasText: 'fysisk PDF-side 36' }).first()
    .getByRole('button', { name: /Se originalkilde/ }).click()
  await expect(page.locator('[data-pdf-page="36"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Se alle funn og kilder ↗' }).click()
  const rental = page.getByRole('dialog').locator('.risk-finding').filter({ hasText: 'Utleie krever styrets godkjenning' }).filter({ hasText: 'fysisk PDF-side 15' }).first()
  await rental.locator('summary').click()
  await expect(rental.locator('blockquote').first()).toContainText('Planlagt helårsutleie av hele leiligheten')
  await rental.getByRole('button', { name: /Se originalkilde/ }).first().click()
  await expect(page.locator('[data-pdf-page="15"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Se alle funn og kilder ↗' }).click()
  const cellar = page.getByRole('dialog').locator('.risk-finding').filter({ hasText: 'Kjelleren: ikke godkjent for varig opphold' })
  await cellar.locator('summary').click()
  await expect(cellar.locator('blockquote').first()).toContainText('Boden i kjelleren er ikke godkjent for varig opphold')
  await cellar.getByRole('button', { name: /Se originalkilde/ }).first().click()
  await expect(page.locator('[data-pdf-page="15"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Juster leie og drift ↗' }).click()
  await page.getByLabel('Forventet leie per år (kr)', { exact: true }).fill('219600')
  await page.getByLabel('År for forutsetningene').fill('2026')
  await page.getByRole('button', { name: 'Bruk som ubekreftede forutsetninger' }).click()
  await expect(page.getByTestId('scenario-cash')).toContainText('−3 879')
  await page.locator('#scenario-equity').fill('1900000')
  await page.locator('#scenario-rate').fill('5')
  await page.locator('#scenario-years').fill('25')
  await expect(page.getByTestId('scenario-cash')).toContainText('3 208')
  await expect(page.getByTestId('scenario-net')).toContainText('4,53')
  await page.getByRole('button', { name: 'Juster leie og drift ↗' }).click()
  await page.getByLabel('Samlet eierbetalt drift per år (kr)', { exact: true }).fill('57600')
  await page.getByLabel('År for forutsetningene').fill('2026')
  await page.getByRole('button', { name: 'Bruk som ubekreftede forutsetninger' }).click()
  await expect(page.getByTestId('scenario-net')).toContainText('4,27')
  await expect(page.getByTestId('scenario-cash')).toContainText('2 408')
  await expect(page.locator('#assessment-heading')).toHaveText('Innhent mer informasjon')
  await page.locator('#scenario-rate').fill('12')
  await expect(page.getByTestId('scenario-cash')).toContainText('−5 330')
  await expect(page.getByTestId('scenario-screening-finance')).toContainText('Kontantstrømmen er negativ')
  await expect(page.locator('#assessment-heading')).toHaveText('Innhent mer informasjon')
  expect(external).toEqual([])
  expect([...new Set(posts)].sort()).toEqual(['/api/document-import', '/api/rent-estimate'])
  await page.getByRole('button', { name: 'Kontroller grunnlaget for screening ↗' }).click()
  await page.getByRole('button', { name: 'Kopier tall fra investeringsoversikten' }).click()
  await page.locator('#confirm-financial').click()
  await expect(page.locator('#import-area-check')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Beregn og vis resultat', exact: true })).toBeHidden()
})
