import {test,expect} from '@playwright/test'
import {financeResponse} from '../../src/test/financeFixtures'

test('auth header returns to the initial choice while Android Back asks to exit without logout',async({page})=>{
 const writes:string[]=[]
 await page.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  if(request.method()!=='GET')writes.push(path)
  if(path.endsWith('/me')||path.endsWith('/auth/session'))return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(request.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'메일주소로 로그인'}).tap()
 writes.length=0
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme)
  await page.getByRole('textbox',{name:'이메일',exact:true}).fill('exit-preview@example.com')
  if(await page.evaluate(()=>/Android/i.test(navigator.userAgent))){
   await page.goBack()
   await expect(page.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeVisible()
   await page.getByRole('button',{name:'계속 사용',exact:true}).tap()
   await expect(page.getByRole('textbox',{name:'이메일',exact:true})).toHaveValue('exit-preview@example.com')
  }
  await page.getByRole('button',{name:'뒤로가기'}).tap();await expect(page.getByRole('button',{name:'메일주소로 로그인'})).toBeVisible()
  await page.getByRole('button',{name:'뒤로가기'}).tap();await expect(page.getByRole('main',{name:'머니시트 시작'})).toBeVisible()
  await page.goBack();await expect(page.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeVisible()
  await page.getByRole('button',{name:'계속 사용',exact:true}).tap();await expect(page.getByRole('main',{name:'머니시트 시작'})).toBeVisible()
  await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'메일주소로 로그인'}).tap()
 }
 expect(writes).toEqual([])
})

test('Google start blocks Back until the pending operation finishes',async({page})=>{
 let finish:(()=>void)|undefined
 await page.route('**/api/v{1,2}/**',async route=>{
  const p=new URL(route.request().url()).pathname
  if(p.endsWith('/me')||p.endsWith('/auth/session'))return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(p.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  if(p.endsWith('/auth/google/start')){await new Promise<void>(resolve=>{finish=resolve});return route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE',message:'Retry',fieldErrors:[]}})}
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'Google로 로그인'}).tap()
 await expect(page.getByRole('button',{name:'뒤로가기'})).toBeDisabled()
 const redirect=await page.evaluate(()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||matchMedia('(display-mode: standalone)').matches)
 await page.goBack()
 if(redirect){await expect(page.getByRole('dialog',{name:'Google 로그인 중이에요'})).toHaveCount(0);await expect(page.getByRole('button',{name:'뒤로가기'})).toBeDisabled();await expect(page.getByRole('button',{name:'Google로 로그인'})).toBeVisible()}
 else await expect(page.getByRole('dialog',{name:'Google 로그인 중이에요'})).toBeVisible()
 await expect.poll(()=>!!finish).toBe(true);finish!()
 await expect(page.getByRole('button',{name:'뒤로가기'})).toBeEnabled()
 await page.getByRole('dialog',{name:'로그인을 완료하지 못했어요'}).getByRole('button',{name:'취소',exact:true}).tap();await page.getByRole('button',{name:'뒤로가기'}).tap();await expect(page.getByRole('main',{name:'머니시트 시작'})).toBeVisible()
})
