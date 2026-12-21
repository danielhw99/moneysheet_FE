import {test,expect,type Page} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

async function install(page:Page,{google=false,uncertain=false}={}){
 let changed=false,verified=false,requests=0,confirmations=0,changes=0,starts=0
 const writes:{path:string;body:unknown}[]=[]
 await page.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  if(req.method()!=='GET')writes.push({path,body:req.postDataJSON()})
  if(changed&&(path.endsWith('/me')||path.endsWith('/auth/session')))return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'expired'}})
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:google,status:verified?'email_change_verified':'idle',email:google?'linked@example.com':null,emailVerificationRequired:false}})
  if(path.endsWith('/me/authentication-methods'))return route.fulfill({json:{userId:profile.id,passwordEnabled:!google,googleLinked:google,googleEmail:google?'linked@example.com':null}})
  if(path.endsWith('/auth/google/start')){starts++;return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})}
  if(path.endsWith('/auth/google/authorization/google')){
   verified=true;return route.fulfill({contentType:'text/html',body:'<script>location.replace("/?google=account")</script>'})
  }
  if(path.endsWith('/me/email-change/challenges')){
   requests++
   const body=req.postDataJSON()
   if(body.currentPassword==='wrong')return route.fulfill({status:401,json:{code:'INVALID_CREDENTIALS',message:'bad'}})
   verified=false
   return route.fulfill({json:{challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60}})
  }
  if(path.endsWith('/me/email-change/confirmations')){
   confirmations++
   if(req.postDataJSON().code!=='001234')return route.fulfill({status:400,json:{code:'VALIDATION',message:'invalid'}})
   return route.fulfill({json:{verificationToken:'a'.repeat(43),expiresAt:new Date(Date.now()+600000).toISOString()}})
  }
  if(path.endsWith('/me/email')){
   changes++;if(uncertain)return route.fulfill({status:500,json:{code:'INTERNAL_ERROR',message:'uncertain'}})
   changed=true;return route.fulfill({status:204})
  }
  const r=financeResponse(req.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 return {writes,counts:()=>({requests,confirmations,changes,starts})}
}
async function open(page:Page){
 await page.goto('/')
 await page.getByRole('button',{name:'MY',exact:true}).tap()
 await page.getByRole('button',{name:'계정관리',exact:true}).tap()
 await page.getByRole('button',{name:/이메일 주소 변경/}).tap()
}
async function verify(page:Page){
 await page.getByLabel('인증번호',{exact:true}).fill('001234')
 await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await expect(page.getByRole('heading',{name:'이메일 인증을 마쳤어요.'})).toBeVisible()
}
test('email flow preserves errors, confirms once, and ends authentication without automatic login',async({page})=>{
 const state=await install(page)
 await open(page)
 await page.getByLabel('새 이메일 주소',{exact:true}).fill('new@example.com')
 await page.getByLabel('현재 비밀번호',{exact:true}).fill('wrong')
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
 await expect(page.getByRole('alert')).toHaveText('현재 비밀번호를 확인해 주세요.')
 await expect(page.getByLabel('현재 비밀번호',{exact:true})).toHaveValue('wrong')
 await page.getByLabel('현재 비밀번호',{exact:true}).fill(' current ')
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
 await page.getByLabel('인증번호',{exact:true}).fill('111111')
 await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await expect(page.getByRole('alert')).toContainText('인증번호가 올바르지 않거나 만료')
 await verify(page)
 await page.getByRole('button',{name:'이메일 변경',exact:true}).tap()
 const dialog=page.getByRole('dialog',{name:'이메일 주소를 변경할까요?'})
 await expect(dialog).toContainText('new@example.com')
 await dialog.getByRole('button',{name:'취소',exact:true}).tap()
 expect(state.counts().changes).toBe(0)
 await page.getByRole('button',{name:'이메일 변경',exact:true}).tap()
 await dialog.getByRole('button',{name:'이메일 변경',exact:true}).tap()
 await expect(page.getByRole('button',{name:'로그인',exact:true})).toBeVisible()
 await expect(page.getByText(/이메일 주소가 변경됐어요/)).toBeVisible()
 expect(state.counts()).toEqual({requests:2,confirmations:2,changes:1,starts:0})
 expect(state.writes.filter(w=>/auth\/(login|logout)$/.test(w.path))).toHaveLength(0)
 expect(state.writes.find(w=>w.path.endsWith('/me/email'))?.body).toEqual({newEmail:'new@example.com',verificationToken:'a'.repeat(43)})
})
test('small-screen themes keep input, clear controls, and final confirmation usable',async({page})=>{
 await install(page);await page.setViewportSize({width:320,height:700})
 await open(page)
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await page.getByLabel('새 이메일 주소',{exact:true}).fill('new@example.com')
  await page.getByRole('button',{name:'새 이메일 주소 지우기'}).tap()
  await expect(page.getByLabel('새 이메일 주소',{exact:true})).toHaveValue('')
  await page.getByLabel('새 이메일 주소',{exact:true}).fill('new@example.com')
  await page.getByLabel('현재 비밀번호',{exact:true}).fill('current')
  await page.getByRole('button',{name:'현재 비밀번호 지우기'}).tap()
  await expect(page.getByLabel('현재 비밀번호',{exact:true})).toHaveValue('')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 await page.getByLabel('현재 비밀번호',{exact:true}).fill('current')
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
 await verify(page)
 await page.getByRole('button',{name:'이메일 변경',exact:true}).tap()
 const dialog=page.getByRole('dialog',{name:'이메일 주소를 변경할까요?'})
 await expect(dialog.getByRole('button',{name:'취소',exact:true})).toBeVisible()
 await expect(dialog.getByRole('button',{name:'이메일 변경',exact:true})).toBeVisible()
 const bounds=await dialog.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320)
 await page.screenshot({path:'test-results/email-change-confirmation.png'})
})
test('Google-only flow restores the new email after verification and sends no password',async({page})=>{
 const state=await install(page,{google:true})
 await open(page)
 await page.getByLabel('새 이메일 주소',{exact:true}).fill('new@example.com')
 await expect(page.getByLabel('현재 비밀번호',{exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'Google 본인 확인',exact:true}).tap()
 const dialog=page.getByRole('dialog',{name:'Google 본인 확인',exact:true})
 await expect(dialog).toBeVisible()
 await dialog.getByRole('button',{name:'취소',exact:true}).tap()
 expect(state.counts().starts).toBe(0)
 await page.getByRole('button',{name:'Google 본인 확인',exact:true}).tap()
 await dialog.getByRole('button',{name:'본인 확인할 Google 계정 linked@example.com'}).tap()
 await expect(page.getByRole('button',{name:'인증번호 받기',exact:true})).toBeEnabled({timeout:30000})
 await expect(page.getByLabel('새 이메일 주소',{exact:true})).toHaveValue('new@example.com')
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
 await verify(page)
 expect(state.writes.find(w=>w.path.endsWith('/email-change/challenges'))?.body).toEqual({newEmail:'new@example.com'})
 expect(state.writes.find(w=>w.path.endsWith('/auth/google/start'))?.body).toMatchObject({purpose:'email_change'})
})
test('uncertain final response stops the flow and never resubmits automatically',async({page})=>{
 const state=await install(page,{uncertain:true});await open(page)
 await page.getByLabel('새 이메일 주소',{exact:true}).fill('new@example.com')
 await page.getByLabel('현재 비밀번호',{exact:true}).fill('current')
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
 await verify(page)
 await page.getByRole('button',{name:'이메일 변경',exact:true}).tap()
 await page.getByRole('dialog').getByRole('button',{name:'이메일 변경',exact:true}).tap()
 await expect(page.getByRole('button',{name:'로그인',exact:true})).toBeVisible()
 await expect(page.getByText(/이메일 변경 결과를 확인하지 못했어요/)).toBeVisible()
 expect(state.counts().changes).toBe(1)
})

test('expired codes require a fresh challenge and password verification',async({page})=>{
 await page.clock.install()
 const state=await install(page);await open(page)
 await page.getByLabel('새 이메일 주소',{exact:true}).fill('new@example.com')
 await page.getByLabel('현재 비밀번호',{exact:true}).fill('current')
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
 await expect(page.getByLabel('인증번호',{exact:true})).toBeVisible()
 await page.clock.fastForward(601000)
 await expect(page.getByText('인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.',{exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'인증번호 확인',exact:true})).toBeDisabled()
 await page.getByRole('button',{name:'인증번호 다시 받기',exact:true}).tap()
 await expect(page.getByLabel('현재 비밀번호',{exact:true})).toHaveValue('')
 await expect(page.getByLabel('새 이메일 주소',{exact:true})).toHaveValue('new@example.com')
 await page.getByLabel('현재 비밀번호',{exact:true}).fill('current')
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
 await expect(page.getByLabel('인증번호',{exact:true})).toHaveValue('')
 expect(state.counts().requests).toBe(2);expect(state.counts().confirmations).toBe(0)
})
