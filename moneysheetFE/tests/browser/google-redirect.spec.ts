import {test,expect as browserExpect} from '@playwright/test'
const expect=browserExpect.configure({timeout:process.env.MONEYSHEET_PLAYWRIGHT_WS_ENDPOINT?60000:5000})
import {financeResponse,profile} from '../../src/test/financeFixtures'
for(const kind of ['ios-login','pwa-login','ios-link','pwa-reauth'] as const){
 test(`${kind} uses a single server redirect without a popup`,async({page,context})=>{
  let authenticated=!kind.endsWith('login'),returned=false,starts=0,opens=0,deletions=0
  page.on('popup',()=>opens++)
  await page.addInitScript(({kind,id})=>{
   localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
   if(kind.startsWith('ios'))Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 iPhone Safari/605.1'})
   else{Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 Chrome/143.0'});Object.defineProperty(navigator,'platform',{get:()=> 'Linux'});const original=window.matchMedia.bind(window);window.matchMedia=query=>{const media=original(query);if(query==='(display-mode: standalone)')Object.defineProperty(media,'matches',{value:true});return media}}
  },{kind,id:profile.id})
  await context.route('**/api/v{1,2}/**',async route=>{
   const path=new URL(route.request().url()).pathname
   if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED'}})
   if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:true,identityEnabled:true,status:returned&&kind.endsWith('reauth')?'reauthenticated':'idle',email:null,emailVerificationRequired:false}})
   if(path.endsWith('/authentication-methods'))return route.fulfill({json:{userId:profile.id,passwordEnabled:!kind.endsWith('reauth'),googleLinked:returned||kind.endsWith('reauth'),googleEmail:returned||kind.endsWith('reauth')?'redirect@example.com':null}})
   if(path.endsWith('/google/start')){starts++;expect(route.request().postDataJSON()).toMatchObject({purpose:kind.endsWith('login')?'login':kind.endsWith('link')?'link':'reauth'});return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})}
   if(path.endsWith('/authorization/google')){returned=true;authenticated=true;return route.fulfill({contentType:'text/html',body:`<script>location.replace('/?google=${kind.endsWith('login')?'login':'account'}')</script>`})}
   if(path.endsWith('/google-deletion')){deletions++;return route.fulfill({status:204,body:''})}
   const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
  })
  await page.goto('/')
  if(kind.endsWith('login')){await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'Google로 로그인'}).tap();await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible()}
  else{
   await page.getByRole('button',{name:'MY',exact:true}).tap();await page.getByRole('button',{name:'계정관리',exact:true}).tap()
   if(kind.endsWith('link')){await page.getByRole('button',{name:'Google 계정 연결',exact:true}).tap();await page.getByLabel('연결 확인 비밀번호').fill('test-password');await page.getByRole('button',{name:'확인 후 Google로 이동'}).tap();await expect(page.getByRole('button',{name:'Google 연결 정보'})).toBeVisible()}
   else{await page.getByRole('button',{name:'회원 탈퇴',exact:true}).tap();await page.getByRole('button',{name:'회원 탈퇴를 위한 Google 확인'}).tap();await expect(page.getByRole('button',{name:'Google 계정 회원 탈퇴',exact:true})).toBeDisabled()}
  }
  expect(starts).toBe(1);expect(opens).toBe(0);expect(deletions).toBe(0)
 })
}
