import { test, expect, type Page } from '@playwright/test'

async function decodedImages(page: Page) {
 const images=page.getByRole('dialog').locator('img')
 for(const image of await images.all()) {
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate(node => node instanceof HTMLImageElement && node.complete && node.naturalWidth > 0 && node.naturalHeight > 0)).toBe(true)
 }
 return images.evaluateAll(nodes => nodes.map(node => (node as HTMLImageElement).currentSrc))
}

for(const theme of ['light','dark','retro']) {
 test(`guide screenshots decode in the complete tutorial and manual (${theme})`, async ({page}) => {
  test.setTimeout(60000)
  // Image publication checks use stable frames; guide-motion.spec covers animation.
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(value => {localStorage.setItem('moneysheet.theme',value);localStorage.setItem('moneysheet.fontSizeStep','3')},theme)
  await page.goto('/tests/browser/budget-start.html?screen=guide')
  const assets=new Set<string>()
  for(let index=0;index<15;index++) {
   for(const src of await decodedImages(page))assets.add(src)
   if(await page.getByRole('heading',{name:'오늘 생활 예산을 확인해요',exact:true}).isVisible()) {
    await page.screenshot({path:`test-results/guide-images-${theme}.png`})
   }
   await page.getByRole('dialog').getByRole('button',{name:index===14?'시작하기':'다음',exact:true}).click()
  }
  expect(assets.size).toBe(17)
  await page.setViewportSize({width:320,height:740})
  await page.goto('/tests/browser/budget-start.html?screen=manual')
  await page.getByRole('button',{name:'앱 설정',exact:true}).click()
  await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
  const topics=await page.locator('.guide-topic-list button').allTextContents()
  expect(topics.length).toBe(14)
  for(const title of topics) {
   await page.getByRole('dialog').getByRole('button',{name:title,exact:true}).click()
   await decodedImages(page)
   await page.getByRole('button',{name:'‹ 목록',exact:true}).click()
  }
  await page.goto('/tests/browser/budget-start.html?screen=notice')
  const notice=page.getByRole('alertdialog')
  const image=notice.getByRole('img')
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
 })
}
