import { test, expect } from '@playwright/test'
import { financeResponse, profile } from '../../src/test/financeFixtures'

test.beforeEach(async({page})=>{
 await page.addInitScript(id=>{
  localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
  localStorage.setItem('moneysheet:install-remind-after:v1',String(Date.now()+86400000))
 },profile.id)
 await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}))
 await page.route('http://127.0.0.1:18444/api/v1/**',async route=>{const response=financeResponse(route.request().url());await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})})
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
 await expect(region.getByText('2 / 2')).toBeVisible()
 expect(await page.locator('.home-month-picker').innerText()).toBe(heading)
 // Wait out compatibility-click suppression before an intentional second tap.
 await page.waitForTimeout(460)
 const alertPromise=page.waitForEvent('dialog')
 const click=region.getByRole('button',{name:/Moneysheet 다운로드/}).tap()
 const alert=await alertPromise;expect(alert.type()).toBe('alert');expect(alert.message()).toBe('공유 → 홈 화면에 추가');await alert.accept();await click
 await expect(page.getByRole('alertdialog')).toHaveCount(0)
 await page.evaluate(()=>window.dispatchEvent(new Event('appinstalled')))
 await expect(region.getByText('1 / 1')).toBeVisible()
 await expect(region.getByText('Moneysheet 다운로드 (설치)',{exact:true})).toHaveCount(0)
})

test('retro banners in home and Daily open display settings',async({page})=>{
 await page.getByRole('button',{name:/레트로 모드 출시/}).tap()
 await expect(page.getByRole('radio',{name:'레트로 모드',exact:true})).toBeVisible()
 await expect(page.locator('.promo-home')).toHaveCount(0)
 await page.getByRole('button',{name:'Daily',exact:true}).tap()
 await expect(page.locator('.daily-content')).toBeVisible()
 const area=await page.locator('.daily-fixed-area').boundingBox(),banner=await page.locator('.promo-daily').boundingBox()
 expect(banner!.width/area!.width).toBeGreaterThan(.20);expect(banner!.width/area!.width).toBeLessThan(.27)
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
 await drag(-100);await expect(region.getByText('2 / 2')).toBeVisible()
 await drag(-100);await expect(region.getByText('1 / 2')).toBeVisible()
 await drag(100);await expect(region.getByText('2 / 2')).toBeVisible()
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
 await expect(region.getByText('2 / 2')).toBeVisible()
 await page.waitForTimeout(300)
 await page.keyboard.press('ArrowLeft');await expect(region).toBeFocused()
 await expect(region.getByText('1 / 2')).toBeVisible()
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


test('banners rotate at five seconds and can be paused on mobile',async({page})=>{
 const region=page.getByRole('region',{name:'머니시트 소식'})
 await expect(region.getByText('1 / 2')).toBeVisible()
 await page.clock.install()
 await page.clock.fastForward(4999)
 await expect(region.getByText('1 / 2')).toBeVisible()
 await page.clock.fastForward(1)
 await expect(region.getByText('2 / 2')).toBeVisible()
 await page.clock.fastForward(260)
 await region.getByRole('button',{name:'배너 자동 전환 일시정지'}).tap()
 await page.clock.fastForward(10000)
 await expect(region.getByText('2 / 2')).toBeVisible()
 await region.getByRole('button',{name:'배너 자동 전환 시작'}).tap()
 await page.clock.fastForward(5000)
 await expect(region.getByText('1 / 2')).toBeVisible()
})
