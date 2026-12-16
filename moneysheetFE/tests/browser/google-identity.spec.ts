import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
// Exercise popup/GIS independently from iOS redirect selection.
test.use({userAgent:'Mozilla/5.0 Chrome/143.0.0.0 Safari/537.36'})
const attemptId='12345678-1234-1234-1234-123456789012'
const sdk=`window.google={accounts:{id:{initialize:function(config){window.gisTestConfig=config},renderButton:function(host){const b=document.createElement('button');b.textContent='Google 계정 선택 (검증용)';b.onclick=function(){window.gisTestConfig.callback({credential:'synthetic-id-token'})};host.appendChild(b)},prompt:function(){},cancel:function(){}}}}`
for(const mode of ['login','signup','cancel','fallback'] as const){
 test(`official Google identity ${mode} respects the server flow`,async({page,context})=>{
  let authenticated=false,returned=false,credentials=0,cancels=0,legacyStarts=0,starts=0
  await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
  await context.route('https://accounts.google.com/gsi/client',route=>mode==='fallback'?route.abort():route.fulfill({contentType:'text/javascript',body:sdk}))
  await context.route('**/api/v{1,2}/**',async route=>{
   const path=new URL(route.request().url()).pathname
   if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED'}})
   if(path.endsWith('/authentication-methods'))return route.fulfill({json:{userId:profile.id,googleLinked:true,googleEmail:'saved@example.com',passwordEnabled:false}})
   if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:true,identityEnabled:true,status:returned?'signup_required':'idle',email:returned?'new@gmail.com':null,emailVerificationRequired:false,...(returned?{name:'Google Name'}:{})}})
   if(path.endsWith('/identity/start')){starts++;return route.fulfill({json:{clientId:'client.apps.googleusercontent.com',attemptId,nonce:'a'.repeat(43)}})}
   if(path.endsWith('/identity/credential')){credentials++;expect(route.request().postDataJSON()).toEqual({attemptId,credential:'synthetic-id-token'});if(mode==='login')authenticated=true;else returned=true;return route.fulfill({status:204,body:''})}
   if(path.endsWith('/identity/cancel')){cancels++;expect(route.request().postDataJSON()).toEqual({attemptId});return route.fulfill({status:204,body:''})}
   if(path.endsWith('/google/start')){legacyStarts++;return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})}
   if(path.endsWith('/authorization/google'))return route.fulfill({contentType:'text/html',body:'<h1>OIDC fallback</h1>'})
   const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
  })
  await page.goto('/')
  if(mode==='signup'){await page.getByRole('button',{name:'회원가입',exact:true}).tap();await page.getByRole('checkbox',{name:'모두 동의합니다'}).check();await page.getByRole('button',{name:'동의하고 계속하기'}).tap();await page.getByRole('button',{name:'Google로 시작하기'}).tap()}
  else{await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'Google로 로그인'}).tap()}
  const dialog=page.getByRole('dialog',{name:'Google 계정으로 계속하기'});await expect(dialog).toBeVisible()
  if(mode!=='fallback')await expect(dialog.getByRole('button',{name:'Google 창에서 다시 시도'})).toHaveCount(0)
  if(mode==='fallback'){
   await expect(dialog.getByRole('alert')).toBeVisible();const opened=page.waitForEvent('popup');await dialog.getByRole('button',{name:'Google 창에서 다시 시도'}).tap();const popup=await opened;await expect(popup.getByRole('heading',{name:'OIDC fallback'})).toBeVisible();expect(cancels).toBe(1);expect(legacyStarts).toBe(1)
  }else if(mode==='cancel'){
   await expect(dialog.getByRole('button',{name:'취소',exact:true})).toBeEnabled();await dialog.getByRole('button',{name:'취소',exact:true}).tap();await expect(dialog).toHaveCount(0);await page.evaluate(()=>{(window as unknown as {gisTestConfig:{callback:(value:{credential:string})=>void}}).gisTestConfig.callback({credential:'late-token'})});expect(credentials).toBe(0);expect(cancels).toBe(1)
  }else{
   await expect(dialog.getByRole('checkbox')).toHaveCount(0)
   await dialog.getByRole('button',{name:'Google 계정 선택 (검증용)'}).tap()
   if(mode==='login')await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible()
   else{await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveValue('Google Name');await expect(page.getByRole('dialog',{name:'이용약관에 동의해 주세요.'})).toHaveCount(0)}
   expect(credentials).toBe(1)
  }
  if(mode==='login'){
   await expect.poll(()=>page.evaluate(()=>localStorage.getItem('moneysheet:google-accounts:v1'))).toContain('saved@example.com')
   authenticated=false
   await page.goto('/')
   await page.getByRole('button',{name:'로그인',exact:true}).tap()
   await page.getByRole('button',{name:'Google로 로그인'}).tap()
   const picker=page.getByRole('dialog',{name:'머니시트에 사용할 계정 선택'})
   await picker.getByText('saved@example.com').tap()
   await expect(dialog.getByRole('button',{name:'Google 계정 선택 (검증용)'})).toBeVisible()
   expect(await page.evaluate(()=>(window as unknown as {gisTestConfig:{login_hint:string}}).gisTestConfig.login_hint)).toBe('saved@example.com')
   expect(credentials).toBe(1)
  }
  expect(starts).toBe(mode==='login'?2:1)
 })
}
