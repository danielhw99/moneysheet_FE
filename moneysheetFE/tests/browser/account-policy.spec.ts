import {test,expect,type Page} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

async function install(page:Page){
 let allowed=false,failed=false,owner=profile.id,writes=0
 await page.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  if(request.method()!=='GET'&&/password|email-change|confirmed-deletion|\/me\/email$/.test(path))writes++
  if(path.endsWith('/me/account-policy'))return route.fulfill({status:failed?500:200,json:failed?{code:'INTERNAL_ERROR',message:'failed'}:{userId:owner,changesAllowed:allowed,reason:allowed?null:'DEMO_ACCOUNT_PROTECTED'}})
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const response=financeResponse(request.url())
  return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 return {allow:(value:boolean)=>{allowed=value},fail:(value:boolean)=>{failed=value},owner:(value:string)=>{owner=value},writes:()=>writes}
}

test('protected account rows and menu remain readable on small screens in every theme',async({page})=>{
 const state=await install(page)
 await page.setViewportSize({width:320,height:700})
 await page.goto('/')
 await page.getByRole('button',{name:'MY',exact:true}).tap()
 await page.getByRole('button',{name:'계정관리',exact:true}).tap()
 await expect(page.getByText('시연 계정',{exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:/이메일 주소 변경/})).toBeDisabled()
 await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toBeDisabled()
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await expect(page.getByText('비밀번호, 이메일 변경과 회원 탈퇴가 제한된 계정입니다.')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:'test-results/account-policy-'+theme+'.png'})
 }
 await page.getByRole('button',{name:'계정 메뉴',exact:true}).tap()
 await expect(page.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'})).toBeDisabled()
 await expect(page.getByRole('menuitem',{name:'로그아웃',exact:true})).toBeEnabled()
 await expect(page.getByRole('menuitem',{name:'모든 기기에서 로그아웃'})).toBeEnabled()
 expect(state.writes()).toBe(0)
})

test('admin changes are rechecked on focus and disable an already open deletion confirmation',async({page})=>{
 const state=await install(page)
 await page.goto('/')
 await page.getByRole('button',{name:'MY',exact:true}).tap()
 await page.getByRole('button',{name:'계정 메뉴',exact:true}).tap()
 const remove=page.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'})
 await expect(remove).toBeDisabled()
 state.allow(true)
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await expect(remove).toBeEnabled()
 await remove.tap()
 const dialog=page.getByRole('dialog',{name:'회원 탈퇴',exact:true})
 await expect(dialog).toBeVisible()
 state.allow(false)
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
 await expect(dialog.getByRole('button',{name:'회원 탈퇴',exact:true})).toBeDisabled()
 await expect(dialog.getByText('시연 계정',{exact:true})).toBeVisible()
 expect(state.writes()).toBe(0)
})

test('a mismatched owner cannot unlock changes and can be retried explicitly',async({page})=>{
 const state=await install(page);state.allow(true);state.owner('999')
 await page.goto('/')
 await page.getByRole('button',{name:'MY',exact:true}).tap()
 await page.getByRole('button',{name:'계정관리',exact:true}).tap()
 await expect(page.getByRole('alert')).toContainText('계정 보호 상태를 확인하지 못했어요.')
 await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toBeDisabled()
 state.owner(profile.id)
 await page.getByRole('button',{name:'다시 확인',exact:true}).tap()
 await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toBeEnabled()
 await page.getByRole('button',{name:'비밀번호 변경',exact:true}).tap()
 await expect(page.getByRole('dialog',{name:'비밀번호 변경',exact:true})).toBeVisible()
 expect(state.writes()).toBe(0)
})

test('write monitoring includes the final email-change endpoint',async({page})=>{
 const state=await install(page);await page.goto('/')
 expect(state.writes()).toBe(0)
 await page.evaluate(async()=>{await fetch('/api/v1/me/email',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({newEmail:'new@example.com',verificationToken:'fixture'})})})
 expect(state.writes()).toBe(1)
})
