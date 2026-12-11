import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
 page.on('pageerror',error=>console.log('PAGEERROR',error.message))
 // No real accounts, backend or operational data are involved.
 await page.route('http://127.0.0.1:18444/api/**', route=>route.abort())
 await page.goto('/tests/browser/fixture.html')
})

test('touch selection closes once and stays closed in wrapping labels', async ({ page }) => {
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message))
 for(const [label,option,counter] of [['카테고리','식비','category'],['결제수단','신용카드','payment'],['고정비 항목','월세','fixed']]) {
  const trigger=page.getByRole('combobox',{name:new RegExp('^'+label)})
  await expect(trigger).toBeEnabled()
  for(let repeat=0;repeat<2;repeat++) {
   const countsBefore=JSON.parse(await page.getByLabel('선택 횟수').innerText())
   await trigger.tap()
   await expect(page.locator('dialog[open]')).toHaveCount(1)
   await page.getByRole('option',{name:option,exact:true}).tap()
   await expect(page.locator('dialog[open]')).toHaveCount(0)
   await expect(trigger).toContainText(option)
   await expect(trigger).toBeFocused()
   await expect(page.getByLabel('선택 횟수')).toHaveText(JSON.stringify({...countsBefore,[counter]:countsBefore[counter]+1}))
   // Include compatibility clicks/focus events arriving after touchend.
   await page.waitForTimeout(350)
   await expect(page.locator('dialog[open]')).toHaveCount(0)
   expect(JSON.parse(await page.getByLabel('선택 횟수').innerText())[counter]).toBe(countsBefore[counter]+1)
  }
 }
 expect(errors).toEqual([])
})

test('close, backdrop, disabled choice and keyboard paths stay usable', async ({ page }) => {
 const trigger=page.getByRole('combobox',{name:'고정비 항목'})
 await trigger.tap();await expect(page.getByRole('option',{name:'선택 불가'})).toBeDisabled()
 await page.getByRole('button',{name:'선택창 닫기'}).tap()
 await expect(page.locator('dialog[open]')).toHaveCount(0)
 await trigger.tap();await page.touchscreen.tap(2,2)
 await expect(page.locator('dialog[open]')).toHaveCount(0)
 await trigger.focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Escape')
 await expect(page.locator('dialog[open]')).toHaveCount(0)
 await trigger.focus();await page.keyboard.press('Enter');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter')
 await expect(trigger).toContainText('월세')
 const triggers=[trigger,page.getByRole('combobox',{name:/^카테고리/}),page.getByRole('combobox',{name:'결제수단',exact:true})]
 for(const item of triggers)await expect(item).toBeEnabled()
 await page.getByRole('button',{name:'입력 잠금 전환'}).tap()
 for(const item of triggers)await expect(item).toBeDisabled()
 await page.getByRole('button',{name:'입력 잠금 전환'}).tap()
 for(const item of triggers)await expect(item).toBeEnabled()
})

test('nested year and month dialogs do not reopen or dismiss their parent', async ({ page }) => {
 await page.getByRole('button',{name:'연월 선택'}).tap()
 for(const [name,option] of [['연도','2026년'],['월','1월']]) {
  await page.getByRole('combobox',{name,exact:true}).tap()
  await page.getByRole('option',{name:option,exact:true}).tap()
  await expect(page.locator('.app-select-dialog')).toHaveCount(0)
  await expect(page.getByRole('button',{name:'이동',exact:true})).toBeVisible()
 }
 await page.getByRole('button',{name:'이동',exact:true}).tap()
 await expect(page.locator('dialog[open]')).toHaveCount(0)
})

test('small viewport and large text keep controls and choices inside the screen', async ({ page }) => {
 await page.setViewportSize({width:320,height:568})
 for(const theme of ['light','dark','retro']) {
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.getByRole('combobox',{name:'고정비 항목'}).tap()
  const box=await page.locator('.app-select-dialog').boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(321)
  await page.getByRole('option',{name:'월세',exact:true}).tap()
 }
 await page.getByLabel('내용',{exact:true}).focus()
 expect(await page.evaluate(()=>window.visualViewport?.scale ?? 1)).toBeCloseTo(1)
})

test('real app shell requests the fixed viewport before and after input focus', async ({ page }) => {
 await page.unroute('http://127.0.0.1:18444/api/**')
 await page.route('http://127.0.0.1:18444/api/**',route=>route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'UNAUTHENTICATED',message:'로그인이 필요합니다.',traceId:'browser-smoke',fieldErrors:[]})}))
 await page.goto('/')
 await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content',/maximum-scale=1.0, user-scalable=no/)
 await page.getByRole('button',{name:'로그인',exact:true}).tap()
 await page.getByRole('button',{name:'메일주소로 로그인',exact:true}).tap()
 const email=page.getByRole('textbox',{name:'이메일',exact:true})
 await expect(email).toBeVisible();await email.tap()
 expect(await page.evaluate(()=>window.visualViewport?.scale ?? 1)).toBeCloseTo(1)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})
