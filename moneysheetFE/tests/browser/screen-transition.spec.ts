import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

for(const reduced of [false,true])test(`screen slides preserve navigation and skip tabs/dialogs (reduce=${reduced})`,async({page})=>{
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
 await page.setViewportSize({width:320,height:700})
 await page.addInitScript(id=>{
  localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
  const state=window as unknown as Window & {slideLog:string[];originalNav?:Element|null};state.slideLog=[]
  const original=Element.prototype.animate
  Element.prototype.animate=function(frames,options){
   if(Array.isArray(frames)&&frames[0]?.transform?.toString().includes('translateX'))state.slideLog.push(frames[0].transform.toString())
   return original.call(this,frames,options)
  }
 },profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 const log=()=>page.evaluate(()=>(window as unknown as Window & {slideLog:string[]}).slideLog)
 await page.goto('/');await page.getByRole('button',{name:'MY',exact:true}).tap()
 await expect(page.getByRole('button',{name:'계정관리',exact:true})).toBeVisible()
 expect(await log()).toEqual([])
 await page.evaluate(()=>{(window as unknown as Window & {originalNav?:Element|null}).originalNav=document.querySelector('.bottom-nav')})
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  const before=(await log()).length
  await page.getByRole('button',{name:'설정',exact:true}).tap()
  await page.getByRole('button',{name:'화면 설정',exact:true}).tap()
  await expect(page.getByText('화면 모드',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
  await expect(page.getByRole('button',{name:'화면 설정',exact:true})).toBeVisible()
  if(!reduced)expect((await log()).slice(before)).toEqual(['translateX(-100%)','translateX(-100%)','translateX(100%)'])
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
  expect(await page.evaluate(()=>document.querySelector('.bottom-nav')===(window as unknown as Window & {originalNav?:Element|null}).originalNav)).toBe(true)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 const beforeTab=(await log()).length
 await page.getByRole('button',{name:'Monthly',exact:true}).tap();await page.getByRole('button',{name:/수입 이번 달/}).tap()
 const beforeForm=(await log()).length
 await page.getByRole('button',{name:/수입 추가/}).tap();await expect(page.getByRole('textbox',{name:'내용',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'취소',exact:true}).tap()
 if(!reduced){expect(beforeForm-beforeTab).toBe(1);expect((await log()).slice(beforeForm)).toEqual(['translateX(-100%)','translateX(100%)'])}
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await page.getByRole('button',{name:/기본지출/}).tap()
 await page.getByRole('button',{name:'예산 잠금 해제'}).tap()
 const beforeFixed=(await log()).length
 await page.getByRole('button',{name:'고정비 추가',exact:true}).tap()
 await expect(page.getByRole('textbox',{name:'항목명',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'취소',exact:true}).tap()
 if(!reduced)expect((await log()).slice(beforeFixed)).toEqual(['translateX(-100%)','translateX(100%)'])
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 const beforeDialog=(await log()).length
 await page.getByRole('button',{name:'앱 설정',exact:true}).tap()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).tap()
 await expect(page.getByRole('dialog',{name:'사용 가이드',exact:true})).toBeVisible()
 expect((await log()).length).toBe(beforeDialog)
 await page.getByRole('button',{name:'닫기',exact:true}).tap()
 if(reduced)expect(await log()).toEqual([])
})
