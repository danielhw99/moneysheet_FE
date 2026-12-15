import {test,expect} from '@playwright/test'

for(const reduced of [false,true])test(`guide entry slides but internal paging stays still (reduce=${reduced})`,async({page})=>{
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
 await page.addInitScript(()=>{
  const state=window as unknown as Window & {guideMoves:string[]};state.guideMoves=[]
  const animate=Element.prototype.animate
  Element.prototype.animate=function(frames,options){
   if(Array.isArray(frames)&&frames[0]?.transform?.toString().includes('translateX')&&frames[0].transform!=='translateX(0)')state.guideMoves.push(frames[0].transform.toString())
   return animate.call(this,frames,options)
  }
 })
 const moves=()=>page.evaluate(()=>(window as unknown as Window & {guideMoves:string[]}).guideMoves)
 const settled=()=>expect(page.locator('[data-slide-snapshot]')).toHaveCount(0)
 await page.goto('/tests/browser/budget-start.html?screen=guide')
 await page.getByRole('button',{name:'다음',exact:true}).click()
 await expect(page.getByRole('heading',{name:'생활 예산을 옮겨주세요'})).toBeVisible()
 await settled()
 await page.getByRole('button',{name:'이전',exact:true}).click()
 await expect(page.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeVisible()
 await settled()
 expect(await moves()).toEqual([])
 await page.goto('/tests/browser/budget-start.html?screen=manual')
 await page.getByRole('button',{name:'앱 설정',exact:true}).click()
 await page.getByRole('button',{name:'사용 가이드',exact:true}).click()
 const topic=page.getByRole('button',{name:'오늘 생활 예산을 확인해요',exact:true})
 await topic.click()
 await settled()
 await expect(page.getByRole('heading',{name:'오늘 생활 예산을 확인해요'})).toBeVisible()
 await expect(page.getByRole('button',{name:'닫기',exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'다음',exact:true}).click()
 await settled()
 await expect(page.getByRole('heading',{name:'내역을 추가해요'})).toBeVisible()
 await page.getByRole('button',{name:'이전',exact:true}).click()
 await settled()
 await expect(page.getByRole('heading',{name:'오늘 생활 예산을 확인해요'})).toBeVisible()
 expect(await moves()).toEqual(reduced?[]:['translateX(100%)'])
 await page.getByRole('button',{name:'‹ 목록',exact:true}).click()
 await settled()
 await expect(topic).toBeFocused()
 expect(await moves()).toEqual(reduced?[]:['translateX(100%)','translateX(-100%)'])
 await expect(page.getByRole('button',{name:'닫기',exact:true})).toBeVisible()
 expect(await page.getByRole('dialog').evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true)
})
