
import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
test('MY account menu fits small screens and preserves cancellation and account settings',async({page})=>{
 let writes=0
 await page.setViewportSize({width:320,height:700})
 await page.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const req=route.request()
  if(req.method()!=='GET'&&/\/(?:logout(?:-all)?|deletion|confirmed-deletion|google-deletion)$/.test(new URL(req.url()).pathname))writes++
  if(req.url().endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(req.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'MY',exact:true}).tap()
 const trigger=page.getByRole('button',{name:'계정 메뉴'})
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await trigger.tap()
  const menu=page.getByRole('menu',{name:'계정 작업'})
  await expect(menu.getByRole('menuitem')).toHaveCount(3)
  await expect(menu.getByRole('menuitem',{name:'모든 기기에서 로그아웃'})).toBeEnabled()
  const bounds=await menu.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320)
  if(theme==='light')await page.screenshot({path:'test-results/my-account-menu.png'})
  await menu.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'}).tap()
  const dialog=page.getByRole('dialog',{name:'회원 탈퇴'})
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button',{name:'취소',exact:true}).tap()
  await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused()
 }
 expect(writes).toBe(0)
 await page.getByRole('button',{name:'프로필 설정',exact:true}).tap()
 await expect(page.getByRole('button',{name:'앱 설정',exact:true})).toHaveCount(0)
 await trigger.tap();await expect(page.getByRole('menuitem')).toHaveCount(3)
 await page.getByRole('menuitem',{name:'로그아웃',exact:true}).tap()
 const profileLogout=page.getByRole('dialog',{name:'정말로 로그아웃 하시겠습니까?'})
 await profileLogout.getByRole('button',{name:'취소',exact:true}).tap()
 await expect(trigger).toBeFocused()
 await expect(page.getByRole('button',{name:'닉네임 수정',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await page.getByRole('button',{name:'계정관리',exact:true}).tap()
 await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'앱 설정',exact:true})).toHaveCount(0)
 await trigger.tap();await expect(page.getByRole('menu',{name:'계정 작업'})).toBeVisible()
 await trigger.tap()
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await page.getByRole('button',{name:'설정',exact:true}).tap()
 await expect(page.getByRole('button',{name:'앱 설정',exact:true})).toHaveCount(0)
 await trigger.tap();await expect(page.getByRole('menuitem')).toHaveCount(3)
 await page.screenshot({path:'test-results/my-settings-account-menu.png'})
 await expect(page.getByRole('button',{name:'회원 탈퇴',exact:true})).toHaveCount(0)
 await trigger.tap()
 for(const label of ['화면 설정','서비스 약관','앱 정보']){
  await page.getByRole('button',{name:label,exact:true}).tap()
  await expect(page.getByRole('button',{name:'앱 설정',exact:true})).toHaveCount(0)
  await trigger.tap();await expect(page.getByRole('menuitem')).toHaveCount(3)
  await page.getByRole('menuitem',{name:'로그아웃',exact:true}).tap()
  const confirm=page.getByRole('dialog',{name:'정말로 로그아웃 하시겠습니까?'})
  await expect(confirm).toBeVisible();await confirm.getByRole('button',{name:'취소',exact:true}).tap()
  await expect(trigger).toBeFocused()
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 }
 expect(writes).toBe(0)
})

test('logout confirmation preserves cancellations, retries failure and ends the local session on success',async({page})=>{
 let logout=0,restores=0
 await page.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname
  if(path.endsWith('/auth/session'))restores++
  if(path.endsWith('/auth/logout')){
   logout++
   return logout===1?route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE',message:'failed'}}):route.fulfill({status:204})
  }
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(req.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'MY',exact:true}).tap()
 for(const destination of ['my','account','settings']){
  if(destination!=='my')await page.getByRole('button',{name:destination==='account'?'계정관리':'설정',exact:true}).tap()
  await page.getByRole('button',{name:'계정 메뉴'}).tap();await page.getByRole('menuitem',{name:'로그아웃',exact:true}).tap()
  const dialog=page.getByRole('dialog',{name:'정말로 로그아웃 하시겠습니까?'})
  await expect(dialog).toBeVisible();expect(logout).toBe(0)
  if(destination==='my')await page.screenshot({path:'test-results/logout-confirmation.png'})
  await dialog.getByRole('button',{name:'취소',exact:true}).tap()
  await expect(page.getByRole('button',{name:'계정 메뉴'})).toBeFocused()
  if(destination!=='my')await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 }
 const initialRestores=restores
 await page.getByRole('button',{name:'계정 메뉴'}).tap();await page.getByRole('menuitem',{name:'로그아웃',exact:true}).tap()
 const dialog=page.getByRole('dialog',{name:'정말로 로그아웃 하시겠습니까?'})
 await dialog.getByRole('button',{name:'로그아웃',exact:true}).tap();await expect(dialog.getByRole('alert')).toBeVisible()
 await expect(page.getByText(profile.email,{exact:true})).toBeVisible()
 await dialog.getByRole('button',{name:'로그아웃',exact:true}).tap()
 await expect(page.getByRole('button',{name:'로그인',exact:true})).toBeVisible()
 expect(logout).toBe(2);expect(restores).toBe(initialRestores)
})

test('all-device logout retries CSRF failure and the second session expires on its next check',async({page,browser})=>{
 let invalidated=false,attempts=0,restores=0
 const requests:{body:string|null;csrf:string|undefined}[]=[]
 const install=async(client:typeof page)=>{
  await client.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
  await client.route('**/api/v{1,2}/**',async route=>{
   const req=route.request(),path=new URL(req.url()).pathname
   if(path.endsWith('/auth/session'))restores++
   if(path.endsWith('/auth/logout-all-confirmed')){
    attempts++;requests.push({body:req.postData(),csrf:req.headers()['x-csrf-token']})
    if(attempts===1)return route.fulfill({status:403,json:{code:'CSRF_INVALID',message:'stale'}})
    invalidated=true;return route.fulfill({status:204})
   }
   if(invalidated&&(path.endsWith('/me')||path.endsWith('/auth/session')))return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'expired'}})
   if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
   const r=financeResponse(req.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
  })
 }
 const otherContext=await browser.newContext({viewport:{width:390,height:844}})
 try{
  const other=await otherContext.newPage()
  await install(page);await install(other)
  await page.goto('/');await page.getByRole('button',{name:'MY',exact:true}).tap()
  await other.goto('http://127.0.0.1:18444/');await other.getByRole('button',{name:'MY',exact:true}).tap()
  await page.bringToFront()
  await page.getByRole('button',{name:'계정 메뉴'}).tap();await page.getByRole('menuitem',{name:'모든 기기에서 로그아웃'}).tap()
  let dialog=page.getByRole('dialog',{name:'모든 기기에서 로그아웃 하시겠습니까?'})
  await expect(dialog).toBeVisible()
  await page.screenshot({path:'test-results/logout-all-confirmation.png'})
  await dialog.getByRole('button',{name:'취소',exact:true}).tap();expect(attempts).toBe(0)
  await page.getByRole('button',{name:'계정 메뉴'}).tap();await page.getByRole('menuitem',{name:'모든 기기에서 로그아웃'}).tap()
  dialog=page.getByRole('dialog',{name:'모든 기기에서 로그아웃 하시겠습니까?'})
  await dialog.getByRole('button',{name:'모든 기기 로그아웃'}).tap()
  await expect(dialog.getByRole('alert')).toContainText('다시 눌러')
  await expect(page.getByText(profile.email,{exact:true})).toBeVisible()
  const before=restores
  await dialog.getByRole('button',{name:'모든 기기 로그아웃'}).tap()
  await expect(page.getByRole('button',{name:'로그인',exact:true})).toBeVisible()
  expect(restores).toBe(before)
  expect(attempts).toBe(2);for(const req of requests){expect(JSON.parse(req.body!)).toEqual({expectedUserId:profile.id});expect(req.csrf).toBeTruthy()}
  await other.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await expect(other.getByRole('button',{name:'로그인',exact:true})).toBeVisible()
 }finally{await otherContext.close()}
})
