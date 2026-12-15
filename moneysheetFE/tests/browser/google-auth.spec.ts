import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
test('Google entry follows only the backend authorization path',async({page})=>{
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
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
test('Google signup accepts explicit consent and age and keeps theme layouts within mobile width',async({page})=>{
 const photoDataUrl=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;return canvas.toDataURL('image/jpeg')})
 let authenticated=false,submitted:Record<string,unknown>|undefined
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Suggested Name',hasPhoto:true,photoDataUrl}})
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
 expect(submitted).toMatchObject({nickname:'Google User',termsAgreed:true,privacyAgreed:true,ageConfirmed:true,useGooglePhoto:false})
 expect(submitted).not.toHaveProperty('password');expect(submitted).not.toHaveProperty('credential')
})

test('signup consent is asked once across the Google round trip and a profile refresh',async({page})=>{
 let returned=false,authenticated=false,submitted:Record<string,unknown>|undefined
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:returned?'signup_required':'idle',email:returned?'new@gmail.com':null,emailVerificationRequired:false,...(returned?{name:'New User'}:{})}})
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
 await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveValue('New User')
 await expect(consent).toHaveCount(0)
 await page.reload()
 await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveValue('New User')
 await expect(consent).toHaveCount(0)
 await page.getByRole('button',{name:'저장',exact:true}).tap()
 await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible()
 expect(submitted).toMatchObject({termsAgreed:true,privacyAgreed:true,ageConfirmed:true})
 expect(await page.evaluate(()=>sessionStorage.getItem('moneysheet:google-signup-consent:v1'))).toBeNull()
})
