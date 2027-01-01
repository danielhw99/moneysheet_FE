import { test, expect } from '@playwright/test'
import { financeResponse, profile } from '../../src/test/financeFixtures'

test.beforeEach(async({page})=>{
 await page.addInitScript(id=>{
  localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
  localStorage.setItem('moneysheet:install-remind-after:v1',String(Date.now()+86400000))
 },profile.id)
 await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}))
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{const response=financeResponse(route.request().url());await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})})
 await page.goto('/',{waitUntil:'domcontentloaded'})
})

test('banner swipe stays inside home, opens installation help and hides after install',async({page})=>{
 const region=page.getByRole('region',{name:'머니시트 소식'})
 await expect(region).toBeVisible()
 const heading=await page.locator('.home-month-picker').innerText()
 await region.evaluate(element=>{
  const start=new Event('touchstart',{bubbles:true});Object.defineProperty(start,'touches',{value:[{identifier:1,clientX:240,clientY:160}]});element.dispatchEvent(start)
  const end=new Event('touchend',{bubbles:true,cancelable:true});Object.defineProperties(end,{touches:{value:[]},changedTouches:{value:[{identifier:1,clientX:100,clientY:160}]}});element.dispatchEvent(end)
 })
 await expect(region.getByRole('img',{name:'2번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 expect(await page.locator('.home-month-picker').innerText()).toBe(heading)
 // Wait out compatibility-click suppression before an intentional second tap.
 await page.waitForTimeout(460)
 const supported=await page.evaluate(()=> 'BeforeInstallPromptEvent' in window || 'onbeforeinstallprompt' in window)
 if(supported){
  await expect(region.getByRole('button',{name:'Moneysheet 다운로드 (설치 방법 보기)'})).toBeEnabled()
  await region.getByRole('button',{name:'Moneysheet 다운로드 (설치 방법 보기)'}).tap()
  const help=page.getByRole('alertdialog',{name:'머니시트를 홈 화면에 추가해 보세요'})
  await expect(help).toContainText('브라우저 메뉴(⋮)')
  await help.getByRole('button',{name:'확인',exact:true}).tap()
  await page.evaluate(()=>{
   (window as unknown as {installCalls:number}).installCalls=0
   const event=new Event('beforeinstallprompt',{cancelable:true})
   Object.assign(event,{prompt:()=>{(window as unknown as {installCalls:number}).installCalls++;return Promise.resolve({outcome:'dismissed'})}})
   window.dispatchEvent(event)
  })
  await region.getByRole('button',{name:/Moneysheet Download/}).tap()
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {installCalls:number}).installCalls)).toBe(1)
 }else{
  await region.getByRole('button',{name:/Moneysheet Download/}).tap()
  const help=page.getByRole('alertdialog',{name:'머니시트를 홈 화면에 추가해 보세요'})
  await expect(help).toContainText('Safari에서 공유 버튼')
  await help.getByRole('button',{name:'확인',exact:true}).tap()
 }
 await expect(page.getByRole('alertdialog')).toHaveCount(0)
 await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')))
 await expect(region.getByRole('img',{name:'1번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 await expect(region.getByText('Moneysheet Download 설치',{exact:true})).toHaveCount(0)
})

test('retro banners in home and Daily open display settings',async({page})=>{
 await page.getByRole('button',{name:/레트로 모드 출시/}).tap()
 await expect(page.getByRole('radio',{name:'레트로 모드',exact:true})).toBeVisible()
 await expect(page.locator('.promo-home')).toHaveCount(0)
 await page.getByRole('button',{name:'Daily',exact:true}).tap()
 await expect(page.locator('.daily-content')).toBeVisible()
 await expect(page.locator('[data-slide-snapshot]')).toHaveCount(0)
 const area=await page.locator('.daily-fixed-area').boundingBox(),banner=await page.locator('.promo-daily').boundingBox()
 expect(banner!.width/area!.width).toBeGreaterThan(.20);expect(banner!.width/area!.width).toBeLessThan(.27)
 const dots=(await page.locator('.promo-daily .promo-controls').boundingBox())!
 expect(Math.abs(dots.x+dots.width/2-banner!.x-banner!.width/2)).toBeLessThan(1)
 await page.getByRole('button',{name:/레트로 모드 출시/}).tap()
 await expect(page.getByRole('radio',{name:'레트로 모드',exact:true})).toBeVisible()
})

test('promotional artwork and creative colors remain the same in all themes at small widths',async({page})=>{
 await page.setViewportSize({width:320,height:568})
 const looks=[]
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  const region=page.getByRole('region',{name:'머니시트 소식'})
  await region.locator('.promo-slide:not([inert]) img').evaluate((img:HTMLImageElement)=>img.decode())
  looks.push(await region.locator('.promo-slide:not([inert])').evaluate(element=>({background:getComputedStyle(element).backgroundColor,color:getComputedStyle(element.querySelector('button')!).color,image:(element.querySelector('img') as HTMLImageElement).currentSrc})))
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 expect(looks[1]).toEqual(looks[0]);expect(looks[2]).toEqual(looks[0])
})

test('mouse dragging loops in both directions and dismissal lasts until reload',async({page})=>{
 const region=page.getByRole('region',{name:'머니시트 소식'})
 await expect(region).toBeVisible()
 expect((await region.boundingBox())!.height).toBe(80)
 const drag=async(dx:number)=>{
  const box=(await region.boundingBox())!
  const x=box.x+box.width/2,y=box.y+box.height/2
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y,{steps:8});await page.mouse.up()
  await page.waitForTimeout(300)
 }
 await drag(-100);await expect(region.getByRole('img',{name:'2번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 await drag(-100);await expect(region.getByRole('img',{name:'1번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 await drag(100);await expect(region.getByRole('img',{name:'2번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 await page.waitForTimeout(160)
 await region.getByRole('button',{name:'배너 닫기'}).tap()
 await page.getByRole('button',{name:'취소',exact:true}).tap()
 await expect(region).toBeVisible()
 await region.getByRole('button',{name:'배너 닫기'}).tap()
 await page.getByRole('button',{name:'배너 숨기기',exact:true}).tap()
 await expect(region).toHaveCount(0)
 await page.getByRole('button',{name:'Daily',exact:true}).tap()
 await expect(page.locator('.promo-daily')).toBeVisible()
 await page.getByRole('button',{name:'홈',exact:true}).tap()
 await expect(region).toHaveCount(0)
 await page.reload({waitUntil:'domcontentloaded'})
 await expect(region).toBeVisible()
})

test('keyboard navigation and closing keep focus on mounted elements',async({page})=>{
 const region=page.getByRole('region',{name:'머니시트 소식'})
 await region.getByRole('button',{name:/레트로 모드 출시/}).focus()
 await page.keyboard.press('ArrowRight');await expect(region).toBeFocused()
 await expect(region.getByRole('img',{name:'2번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 await page.waitForTimeout(300)
 await page.keyboard.press('ArrowLeft');await expect(region).toBeFocused()
 await expect(region.getByRole('img',{name:'1번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 const close=region.getByRole('button',{name:'배너 닫기'})
 await close.focus();await page.keyboard.press('Enter')
 await page.getByRole('button',{name:'취소',exact:true}).click();await expect(close).toBeFocused()
 await page.keyboard.press('Enter');await page.getByRole('button',{name:'배너 숨기기',exact:true}).click()
 await expect(region).toHaveCount(0);await expect(page.locator('main.app-shell')).toBeFocused()
})

test('prepared install event uses the native path without an explanatory popup',async({page})=>{
 await page.evaluate(()=>{
  (window as unknown as {installCalls:number}).installCalls=0
  const event=new Event('beforeinstallprompt',{cancelable:true})
  Object.assign(event,{prompt:()=>{(window as unknown as {installCalls:number}).installCalls++;return Promise.resolve({outcome:'dismissed'})}})
  window.dispatchEvent(event)
 })
 const dialogs:string[]=[];page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.dismiss()})
 await page.getByRole('button',{name:'앱 설정',exact:true}).tap()
 await page.getByRole('button',{name:'Moneysheet 다운로드 (설치)',exact:true}).tap()
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {installCalls:number}).installCalls)).toBe(1)
 expect(dialogs).toEqual([]);await expect(page.getByRole('alertdialog')).toHaveCount(0)
})


test('banners rotate at five seconds with centered dots and no playback controls',async({page})=>{
 // Install the clock before the carousel creates its interval.
 await page.clock.install()
 await page.reload({waitUntil:'domcontentloaded'})
 const region=page.getByRole('region',{name:'머니시트 소식'})
 const indicators=region.getByRole('group',{name:'배너 페이지'})
 await expect(indicators.getByRole('img')).toHaveCount(2)
 await expect(region.getByRole('button',{name:/배너 자동 전환/})).toHaveCount(0)
 await expect(region.getByText(/^\d+ \/ \d+$/)).toHaveCount(0)
 const banner=(await region.boundingBox())!,dots=(await indicators.boundingBox())!
 expect(Math.abs(dots.x+dots.width/2-banner.x-banner.width/2)).toBeLessThan(1)
 await expect(region.getByRole('img',{name:'1번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 await page.clock.fastForward(5000)
 await expect(region.getByRole('img',{name:'2번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
 await page.clock.fastForward(260)
 await page.clock.fastForward(5000)
 await expect(region.getByRole('img',{name:'1번째 배너'}).and(region.locator('[aria-current="true"]'))).toBeVisible()
})


test('download banners keep two title lines and an install image inside compact home and Daily layouts',async({page})=>{
 await page.setViewportSize({width:320,height:568})
 await page.evaluate(()=>document.documentElement.style.setProperty('--font-size-adjustment','3px'))
 for(const placement of ['home','daily']){
  if(placement==='daily')await page.getByRole('button',{name:'Daily',exact:true}).tap()
  const region=page.locator('.promo-'+placement)
  await expect(region).toBeVisible()
  await region.press('ArrowRight')
  const supported=await page.evaluate(()=> 'BeforeInstallPromptEvent' in window || 'onbeforeinstallprompt' in window)
  const banner=region.getByRole('button',{name:supported?'Moneysheet 다운로드 (설치 방법 보기)':'Moneysheet Download 설치',exact:true})
  await expect(banner).toBeVisible()
  await expect(region.locator('.promo-track')).toHaveCSS('transition-property','none')
  const lines=banner.locator('.promo-install-title > span')
  await expect(lines).toHaveText(['Moneysheet',supported?'설치 안내':'Download'])
  await expect(banner).toBeEnabled()
  const first=(await lines.nth(0).boundingBox())!,second=(await lines.nth(1).boundingBox())!
  expect(second.y).toBeGreaterThan(first.y)
  expect(Math.abs(second.x-first.x)).toBeLessThan(1)
  const badge=banner.getByRole('img',{name:'설치'})
  await expect(badge).toHaveAttribute('src','/promotions/install-button-v2.webp')
  await badge.evaluate((image:HTMLImageElement)=>image.decode())
  const bounds=(await region.boundingBox())!
  for(const element of [lines.nth(0),lines.nth(1),badge]){
   const box=(await element.boundingBox())!
   expect(box.x).toBeGreaterThanOrEqual(bounds.x)
   expect(box.x+box.width).toBeLessThanOrEqual(bounds.x+bounds.width)
   expect(box.y+box.height).toBeLessThanOrEqual(bounds.y+bounds.height)
  }
  await region.screenshot({path:test.info().outputPath(placement+'-download.png')})
 }
})

test('an install event arriving before React mounts is preserved for the download action',async({page})=>{
 let release!:()=>void
 const ready=new Promise<void>(resolve=>{release=resolve})
 await page.route('**/src/main.tsx',async route=>{await ready;await route.continue()})
 try {
  await page.reload({waitUntil:'commit'})
  await page.waitForFunction(()=>!!window.__moneysheetInstall)
  await page.evaluate(()=>{
   (window as unknown as {installCalls:number}).installCalls=0
   const event=new Event('beforeinstallprompt',{cancelable:true})
   Object.assign(event,{prompt:()=>{(window as unknown as {installCalls:number}).installCalls++;return Promise.resolve({outcome:'dismissed'})}})
   window.dispatchEvent(event)
  })
 }finally{release()}
 const dialogs:string[]=[];page.on('dialog',async dialog=>{dialogs.push(dialog.message());await dialog.dismiss()})
 await page.getByRole('button',{name:'앱 설정',exact:true}).tap()
 await page.getByRole('button',{name:'Moneysheet 다운로드 (설치)',exact:true}).tap()
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {installCalls:number}).installCalls)).toBe(1)
 expect(dialogs).toEqual([])
})


test('desktop browser hides app installation settings and banners',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
  Object.defineProperty(navigator,'maxTouchPoints',{get:()=>0})
 })
 await page.reload({waitUntil:'domcontentloaded'})
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await expect(page.getByRole('button',{name:/다운로드/})).toHaveCount(0)
 await expect(page.locator('.promo-slide[data-tone="install"]')).toHaveCount(0)
 await page.evaluate(()=>{
  const event=new Event('beforeinstallprompt',{cancelable:true})
  Object.assign(event,{prompt:()=>Promise.reject(new Error('must not run'))});window.dispatchEvent(event)
 })
 await expect(page.getByRole('alertdialog')).toHaveCount(0)
})


test('manual installation popup stays readable across themes and restores settings focus',async({page})=>{
 await page.setViewportSize({width:320,height:568})
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{
   document.documentElement.dataset.theme=theme
   document.documentElement.style.setProperty('--font-size-adjustment','3px')
   const event=new Event('beforeinstallprompt',{cancelable:true})
   Object.assign(event,{prompt:()=>Promise.reject(new Error('unavailable'))});window.dispatchEvent(event)
  },theme)
  const settings=page.getByRole('button',{name:'앱 설정',exact:true})
  await settings.tap()
  await page.getByRole('button',{name:'Moneysheet 다운로드 (설치)',exact:true}).tap()
  const help=page.getByRole('alertdialog',{name:'머니시트를 홈 화면에 추가해 보세요'})
  await expect(help).toBeVisible()
  await expect(help).toContainText('홈 화면에 추가')
  const bounds=(await help.boundingBox())!
  expect(bounds.x).toBeGreaterThanOrEqual(0)
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(321)
  await expect(help.getByRole('button',{name:'확인',exact:true})).toBeFocused()
  await page.screenshot({path:test.info().outputPath('manual-install-'+theme+'.png')})
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)
  await expect(settings).toBeFocused()
 }
})
