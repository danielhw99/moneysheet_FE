import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

test('real login inputs clear independently and retain the password eye action',async({page})=>{
 await page.route('**/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path.endsWith('/me')||path.endsWith('/auth/session'))return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'메일주소로 로그인'}).tap()
 const email=page.getByRole('textbox',{name:'이메일',exact:true}),password=page.getByLabel('비밀번호',{exact:true})
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await email.fill('example@email.com');await password.fill('example password')
  const clear=password.locator('..').getByRole('button',{name:'입력 내용 지우기'}),eye=page.getByRole('button',{name:/비밀번호 (표시|숨기기)/})
  const a=(await clear.boundingBox())!,b=(await eye.boundingBox())!;expect(a.x+a.width).toBeLessThanOrEqual(b.x+1)
  await clear.tap();await expect(password).toHaveValue('');await expect(password).toBeFocused();await expect(email).toHaveValue('example@email.com')
  await expect(page.getByRole('button',{name:'로그인',exact:true})).toBeDisabled()
  await email.locator('..').getByRole('button').tap();await expect(email).toHaveValue('')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:`test-results/real-login-clear-${theme}.png`})
 }
})

test('real basic budget amounts show unit then X and clearing preserves validation',async({page})=>{
 const budgetWrites:string[]=[]
 page.on('request',request=>{if(request.method()!=='GET'&&/\/months\/[^/]+\/living-budget$/.test(new URL(request.url()).pathname))budgetWrites.push(request.url())})
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  if(new URL(route.request().url()).pathname.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'Monthly',exact:true}).tap()
 await page.getByRole('button',{name:/기본지출/}).tap()
 await page.getByRole('button',{name:/^생활 예산/}).tap()
 await page.getByRole('button',{name:'예산 잠금 해제'}).tap()
 const field=page.getByLabel(/주중/)
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme)
  await field.fill('100000')
  const control=field.locator('..'),clear=control.getByRole('button',{name:'금액 지우기'}),unit=control.locator('.input-unit')
  const a=(await unit.boundingBox())!,b=(await clear.boundingBox())!;expect(a.x+a.width).toBeLessThanOrEqual(b.x+1)
  await expect(control.locator('svg')).toHaveAttribute('width','10')
  await clear.tap();await expect(field).toHaveValue('');await expect(field).toBeFocused()
  await page.getByRole('button',{name:'저장',exact:true}).tap()
  await expect(page.getByRole('alert')).toHaveText('금액은 올바른 원 단위 정수로 입력해 주세요.')
  await expect(field).toHaveValue('');expect(budgetWrites).toEqual([])
  await field.fill('11000');await page.screenshot({path:`test-results/real-budget-clear-${theme}.png`})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
})
