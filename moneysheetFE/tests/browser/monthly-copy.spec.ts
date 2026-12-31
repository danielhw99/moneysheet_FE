import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
import {resolve} from 'node:path'

test.use({deviceScaleFactor:2})

// Synthetic finance values only. UPDATE_MONTHLY_GUIDES=1 explicitly regenerates
// the six guide assets from the actual Monthly UI, with identical image bounds.
test('Monthly copy and guide examples use the same expense definition',async({page},testInfo)=>{
 await page.setViewportSize({width:390,height:844})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.clock.install({time:new Date('2026-12-14T12:00:00+09:00')})
 await page.addInitScript(id=>{
  localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
  localStorage.setItem('moneysheet.theme','light')
  localStorage.setItem('moneysheet.fontSizeStep','0')
 },profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const url=route.request().url()
  if(new URL(url).pathname.endsWith('/summaries/monthly'))return route.fulfill({json:{livingBudgetStartDate:'2026-12-01',month:'2026-12',income:2500000,extra:180000,fixedBudget:995900,livingBudgetAmount:341000,basicTotal:1336900,totalExpense:1516900,net:983100}})
  const response=financeResponse(url)
  await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'Monthly',exact:true}).click()
 const monthly=page.locator('.monthly-content')
 await expect(monthly.getByRole('button',{name:/그 외 지출/})).toContainText('고정비와 생활 예산 외 지출')
 await expect(monthly.getByText('저축계좌 출금',{exact:true})).toHaveCount(0)
 await expect(monthly.getByRole('button',{name:/그 외 지출/})).toContainText('180,000원')
 await expect(monthly.locator('.net')).toContainText('983,100원')
 await page.evaluate(()=>document.fonts.ready)
 await page.addStyleTag({content:'.app-settings-dock{visibility:hidden}.monthly-content{flex:none!important;min-height:0!important;height:677px!important}'})
 const examples={overview:['.monthly-list','.status-card'],basic:['.monthly-card:nth-child(1)'],extra:['.monthly-card:nth-child(2)'],income:['.monthly-card:nth-child(3)'],status:['.status-card'],analysis:['.monthly-analysis-entry']}
 for(const [kind,selectors] of Object.entries(examples)){
  const marked=selectors.map(selector=>monthly.locator(selector))
  for(const element of marked)await element.evaluate(node=>{(node as HTMLElement).style.outline='2px solid #dc3939';(node as HTMLElement).style.outlineOffset='3px'})
  const asset=`monthly-${kind}.png`
  const update=process.env.UPDATE_MONTHLY_GUIDES==='1'&&testInfo.project.name==='mobile-chromium'
  await monthly.screenshot({path:update?resolve('src/assets/guides',asset):testInfo.outputPath(asset)})
  for(const element of marked)await element.evaluate(node=>{(node as HTMLElement).style.removeProperty('outline');(node as HTMLElement).style.removeProperty('outline-offset')})
 }
 await page.setViewportSize({width:320,height:740})
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  const card=monthly.getByRole('button',{name:/그 외 지출/})
  // A theme change may swap fonts between separate browser calls. Wait for
  // the font and measure both columns in one layout without relaxing the limit.
  await card.evaluate(async node=>{node.getBoundingClientRect();await document.fonts.ready})
  const {textBox,amountBox}=await card.evaluate(node=>({
   textBox:node.querySelector('small')!.getBoundingClientRect().toJSON(),
   amountBox:node.querySelector('strong')!.getBoundingClientRect().toJSON(),
  }))
  expect(textBox.x+textBox.width,theme).toBeLessThanOrEqual(amountBox.x+1)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await card.screenshot({path:testInfo.outputPath(`monthly-expense-${theme}-large-text.png`)})
 }
 await page.goto('/tests/browser/budget-start.html?screen=manual')
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
 await page.getByRole('button',{name:'그 외 지출을 기록해요',exact:true}).click()
 await expect(page.getByRole('region',{name:'그 외 지출 사용 방법'})).toContainText('고정비와 생활 예산 외에 쓴 돈은 그 외 지출에 기록해요.')
})
