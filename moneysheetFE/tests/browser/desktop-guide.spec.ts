import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 1000 }, isMobile: false, hasTouch: false })

for (const theme of ['light', 'dark', 'retro']) {
 test(`desktop manual keeps its topic and switches illustrations across widths (${theme})`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: theme === 'light' ? 'no-preference' : 'reduce' })
  await page.addInitScript(theme => {
   localStorage.setItem('moneysheet.theme', theme)
   localStorage.setItem('moneysheet.fontSizeStep', '3')
  }, theme)
  await page.goto('/tests/browser/budget-start.html?screen=manual')
  await page.getByRole('button', { name: '앱 설정', exact: true }).click()
  await page.getByRole('button', { name: '사용 가이드', exact: true }).click()
  const dialog=page.getByRole('dialog'), topics=dialog.getByRole('navigation', { name: '사용 가이드 목차' })
  const titles=await topics.getByRole('button').allTextContents()
  for (const title of titles) {
   await topics.getByRole('button', { name: title, exact: true }).click()
   await expect(dialog.locator('[data-slide-snapshot]')).toHaveCount(0)
   await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeFocused()
   for (const image of await dialog.getByRole('img').all()) {
    await expect.poll(()=>image.evaluate(node=>(node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
   }
   expect(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true)
  }
  await topics.getByRole('button', { name: '내역을 추가해요' }).click()
  await expect(topics.getByRole('button', { name: '내역을 추가해요' })).toHaveAttribute('aria-current', 'page')
  const reading=dialog.locator('.tutorial-body')
  expect((await topics.boundingBox())!.x).toBeLessThan((await reading.boundingBox())!.x)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(dialog.locator('.desktop-guide-content')).toHaveCount(0)
  await expect(dialog.getByRole('img', { name: 'Daily 내역 섹션 전체를 빨간 네모로 강조' })).toBeVisible()
  await expect(topics).toHaveCount(0)
  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(dialog.locator('.desktop-guide-content')).toBeVisible()
  await expect(dialog.getByRole('heading', { name: '내역을 추가해요', exact: true })).toBeVisible()
  expect(await dialog.evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(topics.getByRole('button', { name: '내역을 추가해요' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
 })
}

test('desktop onboarding uses the same illustrations and reaches completion', async ({ page }) => {
 await page.emulateMedia({ reducedMotion: 'reduce' })
 await page.goto('/tests/browser/budget-start.html?screen=guide')
 const dialog=page.getByRole('dialog')
 for(let index=0;index<15;index++) {
  if(index>=2&&index<14)await expect(dialog.locator('.desktop-guide-content')).toBeVisible()
  await dialog.getByRole('button', { name: index===14?'시작하기':'다음', exact:true }).click()
 }
 await expect(dialog).toHaveCount(0)
})

test('desktop guide opens and changes pages without slide animation', async ({ page }) => {
 await page.emulateMedia({ reducedMotion: 'no-preference' })
 await page.addInitScript(() => {
  const state=window as unknown as { guideSlides: number }
  state.guideSlides=0
  const animate=Element.prototype.animate
  Element.prototype.animate=function(frames,options) {
   if(this.closest('.guide-dialog') && Array.isArray(frames) && frames.some(frame=>String(frame.transform).includes('translateX')))state.guideSlides++
   return animate.call(this,frames,options)
  }
 })
 await page.goto('/tests/browser/budget-start.html?screen=manual')
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
 const dialog=page.getByRole('dialog')
 expect(await dialog.evaluate(node=>getComputedStyle(node).animationName)).toBe('none')
 await dialog.getByRole('button',{name:'내역을 추가해요',exact:true}).click()
 await dialog.getByRole('button',{name:'다음',exact:true}).click()
 await dialog.getByRole('button',{name:'이전',exact:true}).click()
 await dialog.getByRole('button',{name:'‹ 목록',exact:true}).click()
 expect(await page.evaluate(()=>(window as unknown as {guideSlides:number}).guideSlides)).toBe(0)
})

test('guide restores removed focus across layout changes and preserves surviving focus', async ({ page }) => {
 await page.emulateMedia({ reducedMotion: 'reduce' })
 await page.setViewportSize({ width: 390, height: 844 })
 await page.goto('/tests/browser/budget-start.html?screen=manual')
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
 const dialog=page.getByRole('dialog')
 const heading=dialog.getByRole('heading',{name:'사용 가이드',exact:true})
 await expect(heading).toBeFocused()
 await page.setViewportSize({width:1440,height:1000})
 await expect(heading).toBeFocused()
 await page.setViewportSize({width:390,height:844})
 await expect(heading).toBeFocused()
 await page.setViewportSize({width:1440,height:1000})
 const topic=dialog.getByRole('button',{name:'내역을 추가해요',exact:true})
 await topic.focus()
 await page.setViewportSize({width:390,height:844})
 await expect(topic).toBeFocused()
 await page.setViewportSize({width:1440,height:1000})
 await expect(topic).toBeFocused()
 await topic.click()
 const detail=dialog.getByRole('heading',{name:'내역을 추가해요',exact:true})
 await expect(detail).toBeFocused()
 await page.setViewportSize({width:390,height:844})
 await expect(detail).toBeFocused()
 await page.setViewportSize({width:1440,height:1000})
 await expect(detail).toBeFocused()
 await topic.focus()
 await page.setViewportSize({width:390,height:844})
 await expect(detail).toBeFocused()
 await page.setViewportSize({width:1440,height:1000})
 await dialog.getByRole('button',{name:'‹ 목록',exact:true}).click()
 await heading.focus()
 await page.setViewportSize({width:390,height:844})
 await expect(topic).toBeFocused()
})
