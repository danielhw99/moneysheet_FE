import {test,expect} from '@playwright/test'
import {financeResponse,month,profile} from '../../src/test/financeFixtures'

test('first budget back preserves quick and detailed drafts across the choice screen',async({page})=>{
 test.setTimeout(45000)
 let writes=0
 await page.route('**/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path.endsWith('/budget'))return route.fulfill({status:409,json:{code:'BUDGET_NOT_READY',message:'예산을 설정해 주세요.'}})
  if(path.endsWith('/budget-preparation'))return route.fulfill({json:{month,status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:null,items:[],livingBudgetStartDate:month+'-01',livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}}})
  if(path.endsWith('/budget-setup')){writes++;return route.fulfill({status:503,json:{code:'SERVER',message:'Unexpected save'}})}
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/')
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await page.getByRole('button',{name:'빠른 시작',exact:true}).tap()
  await page.getByRole('textbox',{name:'월 예산을 적어주세요'}).fill('330000')
  await page.getByRole('button',{name:'다음',exact:true}).tap()
  await page.getByRole('textbox',{name:'월 ~ 금 하루 예산',exact:true}).fill('12000')
  if(await page.evaluate(()=>/Android/i.test(navigator.userAgent))){
   await page.goBack()
   await expect(page.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeVisible()
   await page.getByRole('button',{name:'계속 사용',exact:true}).tap()
   await expect(page.getByRole('textbox',{name:'월 ~ 금 하루 예산',exact:true})).toHaveValue('12,000')
   await page.getByRole('button',{name:'월 예산 다시 입력'}).tap()
  }else await page.goBack()
  await expect(page.getByRole('textbox',{name:'월 예산을 적어주세요'})).toHaveValue('330,000')
  await page.getByRole('button',{name:'시작하기로 돌아가기'}).tap()
  await page.getByRole('button',{name:'예산 상세 설정'}).tap()
  await page.getByRole('button',{name:'+ 고정비 추가'}).tap()
  const names=page.getByRole('textbox',{name:'항목명',exact:true}),amounts=page.getByRole('textbox',{name:'예산 금액',exact:true})
  for(let i=0;i<await names.count();i++){await names.nth(i).fill('통신비');await amounts.nth(i).fill('30000')}
  await page.getByRole('button',{name:'다음',exact:true}).tap()
  await page.getByRole('textbox',{name:'한 달 생활 예산을 적어주세요'}).fill('440000')
  await page.getByRole('button',{name:'다음',exact:true}).tap()
  await page.getByRole('textbox',{name:'월 ~ 금 하루 예산',exact:true}).fill('15000')
  await page.getByRole('button',{name:'다음',exact:true}).tap()
  await page.getByRole('radio',{name:/세 번에 나누어/}).check();await page.getByRole('button',{name:'다음',exact:true}).tap()
  await expect(page.getByRole('heading',{name:'언제부터 예산 책정할까요?'})).toBeVisible()
  for(let i=0;i<5;i++)await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
  await expect(page.getByRole('button',{name:'빠른 시작',exact:true})).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button',{name:'빠른 시작',exact:true}).tap();await page.getByRole('button',{name:'다음',exact:true}).tap()
  await expect(page.getByRole('textbox',{name:'월 ~ 금 하루 예산',exact:true})).toHaveValue('12,000')
  await page.getByRole('button',{name:'월 예산 다시 입력'}).tap();await page.getByRole('button',{name:'시작하기로 돌아가기'}).tap()
  await page.getByRole('button',{name:'예산 상세 설정'}).tap();await expect(names.first()).toHaveValue('통신비')
  await page.getByRole('button',{name:'다음',exact:true}).tap();await page.getByRole('button',{name:'다음',exact:true}).tap()
  await expect(page.getByRole('textbox',{name:'월 ~ 금 하루 예산',exact:true})).toHaveValue('15,000')
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 expect(writes).toBe(0)
})

test('existing user cancels draft setup back to Monthly and can reopen it',async({page})=>{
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
 await expect(page.getByRole('button',{name:/기본지출/})).toBeVisible();await expect(page.getByRole('button',{name:'Monthly',exact:true})).toHaveAttribute('aria-current','page')
 await page.getByRole('button',{name:/기본지출/}).tap();await expect(page.getByRole('button',{name:'+ 고정비 추가'})).toBeVisible();expect(writes).toBe(0)
})
