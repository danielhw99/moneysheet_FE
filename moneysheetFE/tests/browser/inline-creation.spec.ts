import { test, expect } from '@playwright/test'

for(const [layout,label] of [['transactions','카테고리'],['transactions','결제수단'],['fixed','결제수단']]) {
 test(`${layout} ${label} creation uses the full row below the controls`,async({page})=>{
  await page.route('http://127.0.0.1:18444/api/**',route=>route.abort())
  await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}))
  await page.setViewportSize({width:320,height:568})
  await page.goto(`/tests/browser/fixture.html?layout=${layout}`,{waitUntil:'domcontentloaded'})
  for(const theme of ['light','dark','retro']) {
   await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
   const trigger=page.getByRole('combobox',{name:new RegExp('^'+label)})
   await expect(trigger).toBeEnabled();await trigger.tap()
   await page.getByRole('option',{name:`＋ ${label} 추가`,exact:true}).tap()
   const form=page.getByRole('group',{name:`${label} 추가`,exact:true})
   const row=await page.locator('.record-selection-row').boundingBox()
   const box=await form.boundingBox()
   expect(box!.width).toBeGreaterThanOrEqual(row!.width-1)
   const title=await form.locator('legend').boundingBox()
   const control=await trigger.boundingBox()
   expect(title!.y).toBeGreaterThanOrEqual(control!.y+control!.height)
   if(label==='결제수단')expect(title!.x).toBeGreaterThanOrEqual(control!.x-2)
   const name=`${label}${theme}`
   await form.getByRole('textbox').fill(name)
   await form.getByRole('button',{name:'추가',exact:true}).tap()
   await expect(form).toHaveCount(0)
   await expect(trigger).toContainText(name)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  }
 })
}

test('switching creation cards never stacks them or clears their drafts',async({page})=>{
 await page.route('http://127.0.0.1:18444/api/**',route=>route.abort())
 await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}))
 await page.goto('/tests/browser/fixture.html',{waitUntil:'domcontentloaded'})
 const category=page.getByRole('combobox',{name:/^카테고리/}),payment=page.getByRole('combobox',{name:'결제수단',exact:true})
 await expect(category).toBeEnabled();await expect(payment).toBeEnabled()
 await category.tap();await page.getByRole('option',{name:'＋ 카테고리 추가',exact:true}).tap()
 await page.getByLabel('새 카테고리 이름').fill('식사')
 await payment.tap();await page.getByRole('option',{name:'＋ 결제수단 추가',exact:true}).tap()
 await expect(page.getByLabel('새 카테고리 이름')).toHaveCount(0)
 await page.getByLabel('새 결제수단 이름').fill('교통카드')
 await category.tap();await page.getByRole('option',{name:'＋ 카테고리 추가',exact:true}).tap()
 await expect(page.getByLabel('새 카테고리 이름')).toHaveValue('식사')
 await expect(page.getByLabel('새 결제수단 이름')).toHaveCount(0)
 await expect(page.locator('.category-add')).toHaveCount(1)
 await payment.tap();await page.getByRole('option',{name:'＋ 결제수단 추가',exact:true}).tap()
 await expect(page.getByLabel('새 결제수단 이름')).toHaveValue('교통카드')
 await expect(page.locator('.category-add')).toHaveCount(1)
})
