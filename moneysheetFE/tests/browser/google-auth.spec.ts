import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
// Exercise popup/GIS independently from iOS redirect selection.
test.use({userAgent:'Mozilla/5.0 Chrome/143.0.0.0 Safari/537.36'})
test('Google entry follows only the backend authorization path',async({page,context})=>{
 await context.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/api/v1/me'||path==='/api/v1/auth/session')return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  if(path==='/api/v1/auth/google/start'){expect(route.request().postDataJSON()).toMatchObject({purpose:'login',rememberMe:true});return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})}
  if(path==='/api/v1/auth/google/authorization/google')return route.fulfill({contentType:'text/html; charset=utf-8',body:'<meta charset="utf-8"><h1>Google 인증 이동 확인</h1>'})
  const response=financeResponse(route.request().url());await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'로그인',exact:true}).tap()
 const opened=page.waitForEvent('popup')
 await page.getByRole('button',{name:'Google로 로그인'}).tap()
 const popup=await opened
 await expect(popup.getByRole('heading',{name:'Google 인증 이동 확인'})).toBeVisible()
 await expect(page.getByRole('dialog',{name:'Google 로그인 중이에요'})).toBeVisible()
 expect(new URL(popup.url()).pathname).toBe('/api/v1/auth/google/authorization/google')
 expect(new URL(page.url()).pathname).toBe('/')
 await popup.close()
})
test('Google signup accepts explicit consent and age and keeps theme layouts within mobile width',async({page,context})=>{
 const photoDataUrl=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;return canvas.toDataURL('image/jpeg')})
 let authenticated=false,submitted:Record<string,unknown>|undefined
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await context.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Suggested Name',hasPhoto:true,photoDataUrl,resultId:'11111111-1111-4111-8111-111111111111'}})
  if(path==='/api/v1/auth/google/signup'){submitted=route.request().postDataJSON();authenticated=true;return route.fulfill({json:profile})}
  const response=financeResponse(route.request().url());await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/?google=login')
 const consent=page.getByRole('dialog',{name:'이용약관에 동의해 주세요.'});await expect(consent).toBeVisible();await expect(consent.getByRole('button',{name:'동의하고 계속하기'})).toBeDisabled();await consent.getByRole('checkbox',{name:'모두 동의합니다'}).check();await consent.getByRole('button',{name:'동의하고 계속하기'}).tap()
 const submit=page.getByRole('button',{name:'저장',exact:true})
 await expect(submit).toBeEnabled()
 await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveValue('Suggested Name')
 await expect(page.getByRole('img',{name:'Google에서 가져온 프로필 사진'})).toBeVisible()
 await page.getByRole('checkbox',{name:'Google 프로필 사진 사용 (선택)'}).uncheck()
 await page.getByRole('textbox',{name:'닉네임'}).fill('Google User')
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 await submit.tap()
 await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible()
 expect(submitted).toMatchObject({resultId:'11111111-1111-4111-8111-111111111111',nickname:'Google User',termsAgreed:true,privacyAgreed:true,ageConfirmed:true,useGooglePhoto:false})
 expect(submitted).not.toHaveProperty('password');expect(submitted).not.toHaveProperty('credential')
})

test('signup consent is asked once across the Google round trip and a profile refresh',async({page,context})=>{
 const reloadTimeout=process.env.MONEYSHEET_PLAYWRIGHT_WS_ENDPOINT?60000:5000
 let returned=false,authenticated=false,submitted:Record<string,unknown>|undefined
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await context.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:returned?'signup_required':'idle',email:returned?'new@gmail.com':null,emailVerificationRequired:false,...(returned?{name:'New User',resultId:'22222222-2222-4222-8222-222222222222'}:{})}})
  if(path==='/api/v1/auth/google/start')return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})
  if(path==='/api/v1/auth/google/authorization/google'){returned=true;return route.fulfill({contentType:'text/html',body:'<script>location.replace("/?google=login")</script>'})}
  if(path==='/api/v1/auth/google/signup'){submitted=route.request().postDataJSON();authenticated=true;return route.fulfill({status:204,body:''})}
  const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'회원가입',exact:true}).tap()
 const consent=page.getByRole('dialog',{name:'이용약관에 동의해 주세요.'})
 await consent.getByRole('checkbox',{name:'모두 동의합니다'}).check()
 await consent.getByRole('button',{name:'동의하고 계속하기'}).tap()
 await page.getByRole('button',{name:'Google로 시작하기'}).tap()
 await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveValue('New User',{timeout:reloadTimeout})
 await expect(consent).toHaveCount(0)
 await page.reload()
 await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveValue('New User',{timeout:reloadTimeout})
 await expect(consent).toHaveCount(0)
 await page.getByRole('button',{name:'저장',exact:true}).tap()
 await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible()
 expect(submitted).toMatchObject({resultId:'22222222-2222-4222-8222-222222222222',termsAgreed:true,privacyAgreed:true,ageConfirmed:true})
 expect(await page.evaluate(()=>sessionStorage.getItem('moneysheet:google-signup-consent:v1'))).toBeNull()
})

test('blocked popup reuses the prepared flow for current-window redirect',async({page,context})=>{
 let starts=0
 await page.addInitScript(()=>{window.open=()=>null})
 await context.route('**/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/api/v1/me'||path==='/api/v1/auth/session')return route.fulfill({status:401,json:{code:'UNAUTHENTICATED'}})
  if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  if(path.endsWith('/google/start')){starts++;return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})}
  if(path.endsWith('/authorization/google'))return route.fulfill({contentType:'text/html',body:'<h1>Redirect fallback</h1>'})
  const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'Google로 로그인'}).tap()
 await expect(page.getByRole('dialog',{name:'로그인 창을 열지 못했어요'})).toBeVisible();await page.getByRole('button',{name:'현재 화면에서 계속'}).tap()
 await expect(page.getByRole('heading',{name:'Redirect fallback'})).toBeVisible();expect(starts).toBe(1)
})

for(const outcome of ['login','cancel','failure'] as const){
 test(`Google popup ${outcome} keeps the parent and handles the server result`,async({page,context})=>{
  let authenticated=false,cancels=0
  await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
  await context.route('**/api/v{1,2}/**',async route=>{
   const path=new URL(route.request().url()).pathname
   if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED'}})
   if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
   if(path.endsWith('/google/cancel')){cancels++;return route.fulfill({status:204,body:''})}
   if(path.endsWith('/google/start'))return outcome==='failure'?route.fulfill({status:500,json:{code:'INTERNAL'}}):route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})
   if(path.endsWith('/authorization/google')){
    if(outcome==='login'){authenticated=true;return route.fulfill({contentType:'text/html',body:'<script>location.replace("/?google=login")</script>'})}
    return route.fulfill({contentType:'text/html',body:'<h1>Google authentication fixture</h1>'})
   }
   const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
  })
  await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'Google로 로그인'}).tap()
  if(outcome==='login'){await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible();await expect.poll(()=>context.pages().length).toBe(1)}
  else{
   const dialog=page.getByRole('dialog',{name:outcome==='failure'?'로그인을 완료하지 못했어요':'Google 로그인 중이에요'})
   await expect(dialog).toBeVisible();await expect(dialog.getByRole('button',{name:'취소',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'취소',exact:true}).tap()
   await expect(dialog).toHaveCount(0);expect(cancels).toBe(1);await expect(page.getByRole('button',{name:'Google로 로그인'})).toBeEnabled()
  }
 })
}
