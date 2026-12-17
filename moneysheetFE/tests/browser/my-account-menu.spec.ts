
import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
test('MY account menu fits small screens and preserves cancellation and account settings',async({page})=>{
 let writes=0
 await page.setViewportSize({width:320,height:700})
 await page.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const req=route.request()
  if(req.method()!=='GET'&&/\/(?:logout(?:-all)?|deletion|google-deletion)$/.test(new URL(req.url()).pathname))writes++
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
  await expect(menu.getByRole('menuitem',{name:'모든 기기에서 로그아웃'})).toBeDisabled()
  const bounds=await menu.boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320)
  if(theme==='light')await page.screenshot({path:'test-results/my-account-menu.png'})
  await menu.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'}).tap()
  const dialog=page.getByRole('dialog',{name:'회원 탈퇴'})
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button',{name:'취소',exact:true}).tap()
  await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused()
 }
 expect(writes).toBe(0)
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
