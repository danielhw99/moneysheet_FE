import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
// Exercise popup/GIS independently from iOS redirect selection.
test.use({userAgent:'Mozilla/5.0 Chrome/143.0.0.0 Safari/537.36'})
for(const purpose of ['link','reauth','cancel'] as const){
 test(`account Google popup ${purpose} returns to the original page`,async({page,context})=>{
  let returned=false,deletions=0,starts=0,cancels=0
  await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
  await context.route('**/api/v{1,2}/**',async route=>{
   const path=new URL(route.request().url()).pathname
   if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:true,status:returned&&purpose==='reauth'?'reauthenticated':'idle',email:null,emailVerificationRequired:false}})
   if(path.endsWith('/authentication-methods'))return route.fulfill({json:{userId:profile.id,passwordEnabled:purpose!=='reauth',googleLinked:purpose==='reauth'||returned,googleEmail:purpose==='reauth'||returned?'test@example.com':null}})
   if(path.endsWith('/google/start')){starts++;expect(route.request().postDataJSON()).toMatchObject({purpose:purpose==='reauth'?'reauth':'link'});return route.fulfill({json:{authorizationUrl:'/api/v1/auth/google/authorization/google'}})}
   if(path.endsWith('/google/cancel')){cancels++;return route.fulfill({status:204,body:''})}
   if(path.endsWith('/google-deletion')){deletions++;return route.fulfill({status:204,body:''})}
   if(path.endsWith('/authorization/google'))return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;display:grid;place-items:center;min-height:100vh}button{min-width:160px;min-height:48px}</style><button id="complete">Google確認</button><script>document.querySelector("button").onclick=()=>location.replace("/?google=account")</script>'})
   const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
  })
  await page.goto('/');await page.getByRole('button',{name:'MY',exact:true}).tap();await page.getByRole('button',{name:'계정관리',exact:true}).tap()
  if(purpose==='reauth')await page.getByRole('button',{name:'회원 탈퇴',exact:true}).tap()
  else{await page.getByRole('button',{name:'Google 계정 연결',exact:true}).tap();await page.getByLabel('연결 확인 비밀번호').fill('test-password')}
  const opened=page.waitForEvent('popup')
  await page.getByRole('button',{name:purpose==='reauth'?'회원 탈퇴를 위한 Google 확인':'확인 후 Google로 이동'}).tap()
  const popup=await opened
  await expect(popup.locator('#complete')).toBeVisible()
  await expect(page.getByRole('dialog',{name:'Google 로그인 중이에요'})).toBeVisible()
  if(purpose==='cancel'){
   await page.getByRole('button',{name:'취소',exact:true}).tap()
   await expect(page.getByLabel('연결 확인 비밀번호')).toHaveValue('test-password');await expect.poll(()=>cancels).toBe(1)
  }else{
   returned=true;await popup.bringToFront();await popup.locator('#complete').tap()
   if(purpose==='link'){await expect(page.getByRole('button',{name:'Google 연결 정보'})).toBeVisible();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('moneysheet:google-accounts:v1'))).toContain('test@example.com')}
   else await expect(page.getByRole('button',{name:'Google 계정 회원 탈퇴',exact:true})).toBeDisabled()
  }
  expect(starts).toBe(1);expect(deletions).toBe(0);expect(new URL(page.url()).pathname).toBe('/')
 })
}
