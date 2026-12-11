import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
test('Google entry follows only the backend authorization path',async({page})=>{
 await page.route('http://127.0.0.1:18444/api/v1/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/api/v1/me'||path==='/api/v1/auth/session')return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  if(path==='/api/v1/auth/google/start'){expect(route.request().postDataJSON()).toMatchObject({purpose:'login',rememberMe:true});return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})}
  if(path==='/api/v1/auth/google/authorization/google')return route.fulfill({contentType:'text/html; charset=utf-8',body:'<meta charset="utf-8"><h1>Google 인증 이동 확인</h1>'})
  const response=financeResponse(route.request().url());await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'로그인',exact:true}).tap()
 await page.getByRole('button',{name:'Google로 로그인'}).tap()
 await expect(page.getByRole('heading',{name:'Google 인증 이동 확인'})).toBeVisible()
 expect(new URL(page.url()).pathname).toBe('/api/v1/auth/google/authorization/google')
})
test('Google signup completes with its name and photo after consent without profile editing',async({page})=>{
 const photoDataUrl=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;return canvas.toDataURL('image/jpeg')})
 let authenticated=false,submitted:Record<string,unknown>|undefined,writes=0
 await page.addInitScript(id=>{localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done');localStorage.setItem(`moneysheet:onboarding:v1:${id}:welcome`,'seen')},profile.id)
 await page.route('http://127.0.0.1:18444/api/v1/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if((path==='/api/v1/me'&&!authenticated)||path==='/api/v1/auth/session')return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Suggested Name',hasPhoto:true,photoDataUrl}})
  if(path==='/api/v1/auth/google/signup'){submitted=route.request().postDataJSON();writes++;authenticated=true;return route.fulfill({json:{...profile,nickname:'Suggested Name'}})}
  if(path==='/api/v1/me'&&authenticated)return route.fulfill({json:{...profile,nickname:'Suggested Name'}})
  const response=financeResponse(route.request().url());await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/?google=login');const consent=page.getByRole('dialog',{name:'이용약관에 동의해 주세요.'});await expect(consent).toBeVisible();await expect(consent.getByRole('button',{name:'동의하고 계속하기'})).toBeDisabled();expect(writes).toBe(0)
 await page.setViewportSize({width:320,height:568})
 for(const theme of ['light','dark','retro']){await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 await consent.getByRole('checkbox',{name:'모두 동의합니다'}).check();await consent.getByRole('button',{name:'동의하고 계속하기'}).tap();await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible();await expect(page.getByRole('heading',{name:'프로필 편집'})).toHaveCount(0);await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveCount(0)
 expect(writes).toBe(1);expect(submitted).toMatchObject({nickname:'Suggested Name',termsAgreed:true,privacyAgreed:true,ageConfirmed:true,useGooglePhoto:true});expect(submitted).not.toHaveProperty('password');expect(submitted).not.toHaveProperty('credential')
})
