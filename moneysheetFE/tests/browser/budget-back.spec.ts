import {test,expect} from '@playwright/test'
import {financeResponse,month,profile} from '../../src/test/financeFixtures'

for(const flow of ['빠른 시작','예산 상세 설정'])test(`first budget Back retains ${flow} without writes`,async({page})=>{
 let writes=0
 await page.addInitScript(id=>{localStorage.removeItem(`moneysheet:onboarding:v1:${id}`);localStorage.removeItem(`moneysheet:onboarding:v1:${id}:welcome`)},profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path.endsWith('/budget'))return route.fulfill({status:409,json:{code:'BUDGET_NOT_READY',message:'예산을 설정해 주세요.'}})
  if(path.endsWith('/budget-preparation'))return route.fulfill({json:{month,status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:null,items:[],livingBudgetStartDate:month+'-01',livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}}})
  if(path.endsWith('/budget-setup')){writes++;return route.fulfill({status:503,json:{code:'SERVER',message:'Unexpected save'}})}
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 for(const theme of ['light','dark','retro']){
  await page.goto('/')
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme)
  await page.getByRole('button',{name:flow,exact:true}).tap()
  if(flow==='빠른 시작'){
   await page.getByRole('textbox',{name:'월 예산을 적어주세요'}).fill('330000')
   await page.getByRole('button',{name:'다음',exact:true}).tap()
   await page.getByRole('textbox',{name:'월 ~ 금 하루 예산',exact:true}).fill('12000')
   await page.goBack()
   await expect(page.getByRole('status',{name:'알림'})).toHaveText('한 번 더 누르면 종료됩니다')
   await expect(page.getByRole('textbox',{name:'월 ~ 금 하루 예산',exact:true})).toHaveValue('12,000')
  }else{
   await expect(page.getByRole('button',{name:'+ 고정비 추가'})).toBeVisible()
   await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
   await expect(page.getByRole('status',{name:'알림'})).toHaveText('한 번 더 누르면 종료됩니다')
   await expect(page.getByRole('button',{name:'+ 고정비 추가'})).toBeVisible()
  }
 }
 expect(writes).toBe(0)
})

test('existing user stays in draft setup after first Back without saving',async({page})=>{
 let ready=true,writes=0
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const p=new URL(route.request().url()).pathname
  if(p.endsWith('/budget')&&!ready)return route.fulfill({status:409,json:{code:'BUDGET_NOT_READY',message:'예산을 설정해 주세요.'}})
  if(p.endsWith('/budget-preparation'))return route.fulfill({json:{month,status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:null,items:[],livingBudgetStartDate:month+'-01',livingBudget:{paymentMode:'monthStart',weekday:11000,saturday:11000,sunday:11000}}})
  if(p.endsWith('/budget-setup'))writes++
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'Monthly',exact:true}).tap();ready=false
 await page.getByRole('button',{name:/기본지출/}).tap()
 await expect(page.getByRole('heading',{name:'매월 일정하게 나가는 고정비를 추가해주세요.'})).toBeVisible()
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await expect(page.getByRole('status',{name:'알림'})).toHaveText('한 번 더 누르면 종료됩니다')
 await expect(page.getByRole('button',{name:'+ 고정비 추가'})).toBeVisible();expect(writes).toBe(0)
})
