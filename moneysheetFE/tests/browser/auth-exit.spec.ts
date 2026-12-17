import {test,expect} from '@playwright/test'
import {financeResponse} from '../../src/test/financeFixtures'

test('auth header and system Back share exit Toast without navigating or logging out',async({page})=>{
 const writes:string[]=[]
 await page.addInitScript(()=>{(window as unknown as {closeCount:number}).closeCount=0;window.close=()=>{(window as unknown as {closeCount:number}).closeCount++}})
 await page.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  if(request.method()!=='GET')writes.push(path)
  if(path.endsWith('/me')||path.endsWith('/auth/session'))return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(request.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 for(const theme of ['light','dark','retro']){
  await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'메일주소로 로그인'}).tap()
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme)
  const email=page.getByRole('textbox',{name:'이메일',exact:true});await email.fill('exit-preview@example.com')
  writes.length=0
  await page.getByRole('button',{name:'뒤로가기'}).tap()
  await expect(page.getByRole('status',{name:'알림'})).toHaveText('한 번 더 누르면 종료됩니다')
  await expect(email).toHaveValue('exit-preview@example.com')
  await page.goBack()
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {closeCount:number}).closeCount)).toBe(1)
  await expect(page.getByRole('status',{name:'알림'})).toContainText('탭을 닫아 주세요')
  await expect(email).toHaveValue('exit-preview@example.com')
  expect(writes).toEqual([])
  await page.screenshot({path:`test-results/double-back-${theme}.png`})
 }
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
 await page.getByRole('dialog',{name:'로그인을 완료하지 못했어요'}).getByRole('button',{name:'취소',exact:true}).tap();await page.getByRole('button',{name:'뒤로가기'}).tap();await expect(page.getByRole('status',{name:'알림'})).toContainText('한 번 더 누르면 종료됩니다')
})

test('Back inside a modal retains the dialog and displays the exit Toast above it',async({page})=>{
 await page.route('**/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path.endsWith('/me')||path.endsWith('/auth/session'))return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'회원가입',exact:true}).tap()
 const dialog=page.getByRole('dialog',{name:'이용약관에 동의해 주세요.'})
 await expect(dialog).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(dialog).toBeVisible()
 const toast=page.getByRole('status',{name:'알림'})
 await expect(toast).toHaveText('한 번 더 누르면 종료됩니다')
 await expect(toast).toBeVisible()
 expect(await toast.evaluate(element=>{const r=element.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===element})).toBe(true)
 await page.screenshot({path:'test-results/modal-exit-toast.png'})
})
