import {expect,test} from '@playwright/test'
import {financeResponse,profile,budget,monthly} from '../../src/test/financeFixtures'

// Both tabs share a synthetic backend. No development/production write is sent.
test('restored demo budgets refresh on app return without clearing an active draft',async({context,page})=>{
 let restored=false,revision=1,budgetReads=0,restores=0
 await context.addInitScript(id=>{localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')},profile.id)
 await context.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),url=request.url(),path=new URL(url).pathname
  if(path.endsWith('/csrf'))return route.fulfill({json:{token:'test',headerName:'X-CSRF-TOKEN'}})
  if(path==='/api/v1/admin/me')return route.fulfill({json:{userId:'99',nickname:'Administrator',permissions:['banners:read','banners:write','demo:manage'],imageFormats:['image/jpeg','image/png'],maxUploadBytes:5242880,maxImageDimension:8192,maxImagePixels:24000000,normalizedMaxDimension:2048,maxNormalizedBytes:2097152,allowedExternalHosts:[]}})
  const account=()=>({userId:profile.id,email:profile.email,changesAllowed:false,baselineSaved:true,revision})
  if(path==='/api/v1/admin/demo-account')return route.fulfill({json:account()})
  if(path==='/api/v1/admin/demo-account/restore'){
   expect(request.postDataJSON()).toEqual({expectedUserId:profile.id,revision})
   restored=true;revision++;restores++;return route.fulfill({json:account()})
  }
  const m=path.match(/months\/(\d{4}-\d{2})/)?.[1]??new URL(url).searchParams.get('month')??new Date().toISOString().slice(0,7)
  if(path.endsWith('/budget')){budgetReads++;const b=budget(m);return route.fulfill({json:restored?{...b,livingBudget:{...b.livingBudget,weekday:22000,saturday:22000,sunday:22000},livingBudgetSummary:{total:b.livingBudgetSummary.total*2,installments:b.livingBudgetSummary.installments.map(n=>n*2)}}:b})}
  if(path.endsWith('/summaries/monthly')){const value=monthly(m);return route.fulfill({json:restored?{...value,livingBudgetAmount:value.livingBudgetAmount*2,basicTotal:value.basicTotal*2,totalExpense:value.basicTotal*2+value.extra,net:value.income-value.basicTotal*2-value.extra}:value})}
  const response=financeResponse(url);return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'Monthly',exact:true}).tap()
 await page.getByRole('button',{name:/기본지출/}).tap()
 await page.getByRole('button',{name:/^생활 예산/}).tap()
 const amount=page.getByRole('textbox',{name:/주중/})
 await expect(amount).toHaveValue('11,000')
 await page.getByRole('button',{name:'예산 잠금 해제',exact:true}).tap()
 await amount.fill('15000')
 const before=budgetReads
 const admin=await context.newPage();await admin.goto('/admin.html')
 await admin.getByRole('button',{name:/^시연 계정 관리/}).tap()
 await admin.getByRole('button',{name:'기준 상태로 복원',exact:true}).tap()
 await admin.getByRole('dialog').getByRole('button',{name:'복원',exact:true}).tap()
 await expect(admin.getByText('시연 데이터를 기준 상태로 복원했어요.')).toBeVisible()
 expect(restores).toBe(1)
 await page.bringToFront();await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await expect(amount).toHaveValue('15,000')
 // Leaving explicitly discards the draft; then the queued refresh loads the baseline.
 await page.getByRole('button',{name:'Monthly',exact:true}).tap()
 const discard=page.getByRole('dialog',{name:'작성 중인 내용이 있어요'})
 await expect(discard).toBeVisible()
 await discard.getByRole('button',{name:'나가기',exact:true}).tap()
 await page.getByRole('button',{name:/기본지출/}).tap()
 await page.getByRole('button',{name:/^생활 예산/}).tap()
 await expect(page.getByRole('textbox',{name:/주중/})).toHaveValue('22,000')
 expect(budgetReads).toBeGreaterThan(before)
 await expect(page.getByRole('dialog')).toHaveCount(0)
 expect(await page.evaluate(id=>localStorage.getItem(`moneysheet:onboarding:v1:${id}`),profile.id)).toBe('done')
 await admin.close()
})
