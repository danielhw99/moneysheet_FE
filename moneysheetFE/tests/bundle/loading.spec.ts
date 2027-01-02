import { test, expect } from '@playwright/test'
import { financeResponse, profile, today, month, monthly } from '../../src/test/financeFixtures'

test.beforeEach(async ({page})=>{
 await page.clock.setFixedTime(new Date(today+'T12:00:00'))
 await page.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const url=new URL(route.request().url())
  if(url.pathname.includes('/daily-balance-checks/'))return route.fulfill({json:{date:url.pathname.split('/').at(-1),actualBalance:123,locked:false}})
  if(url.pathname.endsWith('/analysis/months'))return route.fulfill({json:{items:[{month,status:'ready'}]}})
  if(url.pathname.endsWith('/analysis'))return route.fulfill({json:{month,budgetSummary:monthly(),paymentUsage:{transactionExpense:0,fixedPaid:0,total:0,rows:[]}}})
  return route.fulfill({json:await financeResponse(url).json()})
 })
})

test('guide chunk is requested on demand and delayed cancellation preserves input',async({page})=>{
 const requests:string[]=[]
 page.on('request',request=>requests.push(request.url()))
 let release!:()=>void
 const gate=new Promise<void>(resolve=>{release=resolve})
 await page.route('**/assets/GuideDialog-*.js',async route=>{await gate;await route.continue()})
 await page.goto('/')
 await page.getByRole('button',{name:'Daily',exact:true}).click()
 const balance=page.getByRole('textbox',{name:'체크카드 계좌 잔액',exact:true})
 await expect(balance).toBeEnabled()
 await balance.fill('45000')
 expect(requests.some(url=>/\/(GuideDialog|MonthlyAnalysisScreen|AuthFlow|BasicBudgetScreen|SettingsScreen)-.*\.js/.test(url))).toBe(false)
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
 const loading=page.getByRole('alertdialog')
 await expect(loading).toContainText('사용 가이드 불러오는 중')
 await loading.getByRole('button',{name:'닫기'}).click()
 release()
 await expect(balance).toHaveValue('45,000')
 await expect(page.getByRole('dialog')).toHaveCount(0)
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
 await expect(page.getByRole('dialog',{name:'사용 가이드'})).toBeVisible()
 await page.getByRole('button',{name:'닫기',exact:true}).click()
 await expect(balance).toHaveValue('45,000')
 expect(requests.filter(url=>/\/GuideDialog-.*\.js/.test(url))).toHaveLength(1)
})

test('guide request failure offers recovery without reloading or discarding input',async({page})=>{
 await page.route('**/assets/GuideDialog-*.js',route=>route.abort('failed'))
 let documentRequests=0
 page.on('request',request=>{if(request.isNavigationRequest())documentRequests++})
 await page.goto('/')
 await page.getByRole('button',{name:'Daily',exact:true}).click()
 const balance=page.getByRole('textbox',{name:'체크카드 계좌 잔액',exact:true})
 await expect(balance).toBeEnabled()
 await balance.fill('55000')
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
 const failure=page.getByRole('alertdialog')
 await expect(failure).toContainText('사용 가이드 화면을 불러오지 못했어요')
 await expect(failure.getByRole('button',{name:'다시 시도'})).toBeVisible()
 let unloadPrompts=0
 page.on('dialog',async dialog=>{
  expect(dialog.type()).toBe('beforeunload')
  unloadPrompts++
  await dialog.dismiss()
 })
 await failure.getByRole('button',{name:'새로고침'}).click()
 await expect.poll(()=>unloadPrompts).toBe(1)
 await failure.getByRole('button',{name:'닫기'}).click()
 await expect(balance).toHaveValue('55,000')
 expect(documentRequests).toBe(1)
})

test('cancelling budget loading without a prepared month returns to Monthly',async({page})=>{
 await page.route('**/api/v2/months/*/budget',route=>route.fulfill({status:409,json:{code:'BUDGET_NOT_READY',message:'예산을 설정해 주세요.'}}))
 let release!:()=>void
 const gate=new Promise<void>(resolve=>{release=resolve})
 await page.route('**/assets/BasicBudgetScreen-*.js',async route=>{await gate;await route.continue()})
 try {
  await page.goto('/')
  await expect(page.getByRole('status')).toContainText('기본지출 불러오는 중')
  await page.getByRole('button',{name:'돌아가기',exact:true}).click()
  await expect(page.getByRole('main').getByRole('button',{name:/기본지출/})).toBeVisible()
  await expect(page.getByText('기본지출 불러오는 중…',{exact:true})).toHaveCount(0)
 } finally { release() }
})

test('analysis, budget and settings chunks load on first entry and remain usable on revisit',async({page})=>{
 const fullWidth=async()=>{
  const difference=await page.locator('.workspace-content > .deferred-feature:not([data-slide-snapshot]) > .detail-shell').evaluate(node=>{
   const maximum=parseFloat(getComputedStyle(node).maxWidth)
   const available=node.parentElement!.clientWidth
   return Math.abs(node.getBoundingClientRect().width-Math.min(available,Number.isFinite(maximum)?maximum:available))
  })
  expect(difference).toBeLessThanOrEqual(1)
 }
 const requests:string[]=[]
 page.on('request',request=>requests.push(request.url()))
 await page.goto('/')
 await page.getByRole('button',{name:'Monthly',exact:true}).click()
 await page.getByRole('main').getByRole('button',{name:/월별 분석/}).click()
 await expect(page.getByRole('main').locator('.topbar-title')).toHaveText('월별 분석')
 await fullWidth()
 await expect(page.getByText('예산 기준 월 현황',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Monthly',exact:true}).click()
 await page.getByRole('main').getByRole('button',{name:/기본지출/}).click()
 await expect(page.locator('.budget-menu')).toBeVisible()
 await fullWidth()
 await page.getByRole('button',{name:/생활 예산.*요일별/}).click()
 await expect(page.getByRole('main').locator('.topbar-title')).toHaveText('생활 예산')
 if(await page.getByRole('button',{name:'화면 설정',exact:true}).count())await page.getByRole('button',{name:'화면 설정',exact:true}).click()
 else {
  await page.getByRole('button',{name:'MY',exact:true}).click()
  await page.getByRole('button',{name:'설정',exact:true}).click()
  await page.getByRole('button',{name:'화면 설정',exact:true}).click()
 }
 await expect(page.getByText('화면 모드',{exact:true})).toBeVisible()
 await fullWidth()
 await page.getByRole('button',{name:'Monthly',exact:true}).click()
 await page.getByRole('main').getByRole('button',{name:/월별 분석/}).click()
 await expect(page.getByText('예산 기준 월 현황',{exact:true})).toBeVisible()
 for(const name of ['MonthlyAnalysisScreen','BasicBudgetScreen','SettingsScreen'])expect(requests.filter(url=>new RegExp('/'+name+'-.*\\.js').test(url))).toHaveLength(1)
})

test('signed-out entry loads authentication without loading guide or analysis',async({page})=>{
 const requests:string[]=[]
 page.on('request',request=>requests.push(request.url()))
 await page.route('**/api/v1/auth/session*',route=>route.fulfill({status:401,json:{code:'UNAUTHORIZED',message:'로그인이 필요해요.'}}))
 await page.goto('/')
 await page.getByRole('button',{name:'로그인',exact:true}).click()
 await page.getByRole('button',{name:'메일주소로 로그인',exact:true}).click()
 await expect(page.getByRole('textbox',{name:'이메일',exact:true})).toBeVisible()
 expect(requests.some(url=>/\/AuthFlow-.*\.js/.test(url))).toBe(true)
 expect(requests.some(url=>/\/(GuideDialog|MonthlyAnalysisScreen)-.*\.js/.test(url))).toBe(false)
})
