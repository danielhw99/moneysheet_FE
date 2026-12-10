import { test, expect } from '@playwright/test'

// Browser automation does not open an OS keyboard. Simulate its two viewport
// resize policies while using the actual BottomNav, hook and application CSS.
for (const layout of [false,true]) {
 test(`keyboard hides navigation and restores selection (layout=${layout})`,async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
   const viewport=new EventTarget()
   Object.defineProperty(viewport,'height',{value:844,writable:true})
   Object.defineProperty(window,'visualViewport',{value:viewport,configurable:true})
  })
  await page.goto('/tests/browser/keyboard.html')
  const nav=page.locator('.bottom-nav')
  await expect(nav).toBeVisible()
  await nav.evaluate(element=>element.setAttribute('data-instance','original'))
  for (const theme of ['light','dark','retro']) {
   await page.evaluate(theme=>{
    document.documentElement.dataset.theme=theme
    document.documentElement.style.setProperty('--font-size-adjustment','3px')
   },theme)
   for (const field of ['금액','메모']) {
    await page.getByLabel(field,{exact:true}).tap()
    await expect(nav).toBeVisible()
    if(layout) await page.setViewportSize({width:390,height:484})
    else await page.evaluate(()=>{Object.assign(window.visualViewport!,{height:484});window.visualViewport!.dispatchEvent(new Event('resize'))})
    await expect(nav).toBeHidden()
    await page.getByLabel(field,{exact:true}).fill(field==='금액'?'12345':'키보드 입력')
    await page.getByRole('form',{name:'테스트 입력'}).evaluate(element=>element.scrollTop=element.scrollHeight)
    const save=page.getByRole('button',{name:'저장',exact:true})
    if(layout) await expect(save).toBeInViewport()
    else {
     const bounds=await save.evaluate(element=>{
      const rect=element.getBoundingClientRect()
      return {top:rect.top,bottom:rect.bottom}
     })
     expect(bounds.top).toBeGreaterThanOrEqual(0)
     expect(bounds.bottom).toBeLessThanOrEqual(484)
    }
    await page.getByLabel(field,{exact:true}).evaluate(element=>(element as HTMLElement).blur())
    await expect(nav).toBeHidden()
    if(layout) await page.setViewportSize({width:390,height:704})
    else await page.evaluate(()=>{Object.assign(window.visualViewport!,{height:704});window.visualViewport!.dispatchEvent(new Event('resize'))})
    await expect(nav).toBeHidden()
    if(layout) await page.setViewportSize({width:390,height:844})
    else await page.evaluate(()=>{Object.assign(window.visualViewport!,{height:844});window.visualViewport!.dispatchEvent(new Event('resize'))})
    await expect(nav).toBeVisible()
    await expect(nav).toHaveAttribute('data-instance','original')
    await expect(page.getByRole('button',{name:'Daily',exact:true})).toHaveAttribute('aria-current','page')
    await page.getByRole('form',{name:'테스트 입력'}).evaluate(element=>element.scrollTop=0)
   }
  }
  await page.getByRole('button',{name:'MY',exact:true}).tap()
  await expect(page.getByRole('button',{name:'MY',exact:true})).toHaveAttribute('aria-current','page')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 })
}
