import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

for(const reduced of [false,true])test(`screen slides preserve navigation and slide tabs and skip dialogs (reduce=${reduced})`,async({page})=>{
 test.setTimeout(45000)
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
 await page.setViewportSize({width:320,height:700})
 await page.addInitScript(id=>{
  localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
  const state=window as unknown as Window & {slideLog:string[];originalNav?:Element|null};state.slideLog=[]
  const original=Element.prototype.animate
  Element.prototype.animate=function(frames,options){
   if(Array.isArray(frames)&&frames[0]?.transform?.toString().includes('translateX')&&frames[0].transform!=='translateX(0)')state.slideLog.push(frames[0].transform.toString())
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
 expect(await log()).toEqual(reduced?[]:['translateX(100%)'])
 await page.evaluate(()=>{(window as unknown as Window & {originalNav?:Element|null}).originalNav=document.querySelector('.bottom-nav')})
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  const before=(await log()).length
  await page.getByRole('button',{name:'설정',exact:true}).tap()
  await page.getByRole('button',{name:'화면 설정',exact:true}).tap()
  await expect(page.getByText('화면 모드',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
  await expect(page.getByRole('button',{name:'화면 설정',exact:true})).toBeVisible()
  if(!reduced)expect((await log()).slice(before)).toEqual(['translateX(100%)','translateX(100%)','translateX(-100%)'])
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
  expect(await page.evaluate(()=>document.querySelector('.bottom-nav')===(window as unknown as Window & {originalNav?:Element|null}).originalNav)).toBe(true)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 const beforeTab=(await log()).length
 await page.getByRole('button',{name:'Monthly',exact:true}).tap();await page.getByRole('button',{name:/수입 이번 달/}).tap()
 const beforeForm=(await log()).length
 await page.getByRole('button',{name:/수입 추가/}).tap();await expect(page.getByRole('textbox',{name:'내용',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'취소',exact:true}).tap()
 if(!reduced){expect(beforeForm-beforeTab).toBe(2);expect((await log()).slice(beforeForm)).toEqual(['translateX(100%)','translateX(-100%)'])}
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await page.getByRole('button',{name:/기본지출/}).tap()
 await page.getByRole('button',{name:/^고정지출/}).tap()
 await page.getByRole('button',{name:'예산 잠금 해제'}).tap()
 const beforeFixed=(await log()).length
 await page.getByRole('button',{name:'고정비 추가',exact:true}).tap()
 await expect(page.getByRole('textbox',{name:'항목명',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'취소',exact:true}).tap()
 if(!reduced)expect((await log()).slice(beforeFixed)).toEqual(['translateX(100%)','translateX(-100%)'])
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 const beforeDialog=(await log()).length
 await page.getByRole('button',{name:'앱 설정',exact:true}).tap()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).tap()
 await expect(page.getByRole('dialog',{name:'사용 가이드',exact:true})).toBeVisible()
 expect((await log()).length).toBe(beforeDialog)
 await page.getByRole('button',{name:'닫기',exact:true}).tap()
 if(reduced)expect(await log()).toEqual([])
})

test('completed slide stays opaque without restarting the old fade',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  if(new URL(route.request().url()).pathname.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'MY',exact:true}).tap();await page.getByRole('button',{name:'설정',exact:true}).tap()
 const result=await page.evaluate(async()=>{
  const element=document.querySelector<HTMLElement>('.workspace-content > .deferred-feature')!
  const slide=element.getAnimations().find(a=>a.id==='moneysheet-screen-slide')
  if(!slide)throw new Error('Expected an active screen slide')
  const frames=(slide.effect as KeyframeEffect).getKeyframes()
  const outgoing=document.querySelector<HTMLElement>('[data-slide-snapshot]')!
  const oldSlide=outgoing.getAnimations().find(a=>a.id==='moneysheet-screen-slide-outgoing')!
  slide.pause();oldSlide.pause();slide.currentTime=150;oldSlide.currentTime=150
  const currentBounds=element.getBoundingClientRect(),previousBounds=outgoing.getBoundingClientRect()
  const retained={hasPrevious:!!outgoing.querySelector('.my-content'),inert:outgoing.inert,hidden:outgoing.getAttribute('aria-hidden'),duplicateIds:outgoing.querySelectorAll('[id]').length,gap:Math.abs(previousBounds.right-currentBounds.left)}
  slide.play();oldSlide.play()
  await slide.finished
  await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
  return {retained,snapshots:document.querySelectorAll('[data-slide-snapshot]').length,firstTransform:frames[0].transform,opacity:getComputedStyle(element).opacity,animations:element.getAnimations().map(a=>(a as CSSAnimation).animationName)}
 })
 expect(result.retained).toMatchObject({hasPrevious:true,inert:true,hidden:'true',duplicateIds:0})
 expect(result.retained.gap).toBeLessThanOrEqual(1);expect(result.snapshots).toBe(0)
 expect(result.firstTransform).toBe('translateX(100%)')
 expect(result.opacity).toBe('1');expect(result.animations).not.toContain('ms-appear')
})

test('bottom tabs slide in their visual order while keeping the menu fixed',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  if(new URL(route.request().url()).pathname.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/');await expect(page.getByRole('button',{name:'홈',exact:true})).toHaveAttribute('aria-current','page')
 await page.locator('.bottom-nav').evaluate(e=>e.setAttribute('data-review-instance','original'))
 for(const [tab,first] of [['Daily','100%'],['Monthly','100%'],['MY','100%'],['Monthly','-100%'],['Daily','-100%'],['홈','-100%'],['MY','100%'],['홈','-100%']] as const){
  await page.getByRole('button',{name:tab,exact:true}).tap()
  const actual=await page.evaluate(async()=>{
   const target=document.querySelector<HTMLElement>('.workspace-content > :first-child')!
   const animation=target.getAnimations().find(a=>a.id==='moneysheet-screen-slide')!
   if(!animation)throw Error('Tab transition did not animate')
   const first=(animation.effect as KeyframeEffect).getKeyframes()[0].transform
   await animation.finished
   return {first,snapshots:document.querySelectorAll('[data-slide-snapshot]').length,opacity:getComputedStyle(target).opacity}
  })
  expect(actual.first).toBe(`translateX(${first})`);expect(actual.snapshots).toBe(0);expect(actual.opacity).toBe('1')
  await expect(page.getByRole('button',{name:tab,exact:true})).toHaveAttribute('aria-current','page')
  await expect(page.locator('.bottom-nav')).toHaveAttribute('data-review-instance','original')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
})
