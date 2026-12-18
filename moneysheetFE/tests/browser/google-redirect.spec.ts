import {test,expect as browserExpect} from '@playwright/test'
const expect=browserExpect.configure({timeout:process.env.MONEYSHEET_PLAYWRIGHT_WS_ENDPOINT?60000:5000})
import {financeResponse,profile} from '../../src/test/financeFixtures'
for(const kind of ['ios-login','pwa-login','ios-link','pwa-reauth'] as const){
 test(kind==='pwa-reauth'?'PWA deletes after one confirmation without redirect':`${kind} keeps the bottom account list before a single server redirect`,async({page,context})=>{
  const account=kind==='pwa-login'?{id:'2',nickname:'Second',email:'second@example.com'}:{...profile,email:'redirect@example.com'}
  let authenticated=!kind.endsWith('login'),returned=false,starts=0,opens=0,deletions=0
  page.on('popup',()=>opens++)
  await page.addInitScript(({kind,id})=>{
   localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
   localStorage.setItem('moneysheet:google-accounts:v1',JSON.stringify([{id,nickname:'저장한 계정',email:'redirect@example.com'},{id:'2',nickname:'두 번째 계정',email:'second@example.com'}]))
   if(kind.startsWith('ios'))Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 iPhone Safari/605.1'})
   else{Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 Chrome/143.0'});Object.defineProperty(navigator,'platform',{get:()=> 'Linux'});const original=window.matchMedia.bind(window);window.matchMedia=query=>{const media=original(query);if(query==='(display-mode: standalone)')Object.defineProperty(media,'matches',{value:true});return media}}
   localStorage.setItem('moneysheet:onboarding:v1:2','done')
  },{kind,id:profile.id})
  await context.route('**/api/v{1,2}/**',async route=>{
   const path=new URL(route.request().url()).pathname
   if((path==='/api/v1/me'||path==='/api/v1/auth/session')&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED'}})
   if(path==='/api/v1/me'||path==='/api/v1/auth/session')return route.fulfill({json:account})
   if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:true,identityEnabled:true,status:returned&&kind.endsWith('reauth')?'reauthenticated':'idle',email:null,emailVerificationRequired:false}})
   if(path.endsWith('/authentication-methods'))return route.fulfill({json:{userId:account.id,passwordEnabled:!kind.endsWith('reauth'),googleLinked:returned||kind.endsWith('reauth'),googleEmail:returned||kind.endsWith('reauth')?account.email:null}})
   if(path.endsWith('/google/start')){starts++;expect(route.request().postDataJSON()).toMatchObject({purpose:kind.endsWith('login')?'login':kind.endsWith('link')?'link':'reauth'});if(kind.endsWith('login'))expect(route.request().postDataJSON()).toMatchObject({loginHint:kind.startsWith('pwa')?'second@example.com':'redirect@example.com'});else expect(route.request().postDataJSON()).not.toHaveProperty('loginHint');return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'+(kind.endsWith('login')?'?attempt=12345678-1234-4234-8234-123456789012':'')}})}
   if(path.endsWith('/authorization/google')){returned=true;authenticated=true;return route.fulfill({contentType:'text/html',body:`<script>location.replace('/?google=${kind.endsWith('login')?'login':'account'}')</script>`})}
   if(path.endsWith('/confirmed-deletion')){expect(route.request().postDataJSON()).toEqual({expectedUserId:account.id});authenticated=false;deletions++;return route.fulfill({status:204,body:''})}
   const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
  })
  await page.goto('/')
  if(kind.endsWith('login')){await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'Google로 로그인'}).tap();const bottom=page.getByRole('dialog',{name:'머니시트에 사용할 계정 선택'});await expect(bottom).toBeVisible();await expect.poll(()=>bottom.evaluate(node=>{const style=getComputedStyle(node);return [style.animationName,style.animationDuration]})).toEqual(['google-auth-rise','0.2s']);await expect(bottom.getByText('redirect@example.com')).toBeVisible();expect(starts).toBe(0);await bottom.getByRole('button',{name:kind.startsWith('pwa')?/두 번째 계정/:/저장한 계정/}).tap();await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible()}
  else{
   await page.getByRole('button',{name:'MY',exact:true}).tap();await page.getByRole('button',{name:'계정관리',exact:true}).tap()
   if(kind.endsWith('link')){await page.getByRole('button',{name:'Google 계정 연결',exact:true}).tap();await page.getByLabel('연결 확인 비밀번호').fill('test-password');await page.getByRole('button',{name:'확인 후 Google로 이동'}).tap();await expect(page.getByRole('button',{name:'Google 연결 정보'})).toBeVisible()}
   else{await page.getByRole('button',{name:'계정 메뉴'}).tap();await page.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'}).tap();await page.getByRole('button',{name:'회원 탈퇴',exact:true}).tap();await expect(page.getByText('회원 탈퇴가 완료됐어요.')).toBeVisible();expect(starts).toBe(0);expect(opens).toBe(0);expect(deletions).toBe(1);return}
  }
  if(kind.endsWith('login')){
   await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('moneysheet:google-accounts:v1')??'[]')[0])).toEqual(account)
  }
  expect(starts).toBe(1);expect(opens).toBe(0);expect(deletions).toBe(0)
 })
}
