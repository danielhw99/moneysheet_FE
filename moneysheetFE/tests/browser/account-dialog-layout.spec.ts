import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

test('password dialog keeps cancellation on one line and actions aligned',async({page})=>{
 await page.addInitScript(id=>localStorage.setItem('moneysheet:onboarding:v1:'+id,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  if(route.request().url().endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(route.request().url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'MY',exact:true}).tap()
 await page.getByRole('button',{name:'계정관리',exact:true}).tap()
 await page.getByRole('button',{name:'비밀번호 변경',exact:true}).tap()
 const dialog=page.getByRole('dialog',{name:'비밀번호 변경',exact:true})
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844})
  for(const theme of ['light','dark','retro']){
   await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
   await page.screenshot({path:`test-results/account-password-${width}-${theme}.png`})
   const cancel=dialog.getByRole('button',{name:'취소',exact:true}),save=dialog.getByRole('button',{name:'비밀번호 변경하기'})
   const c=(await cancel.boundingBox())!,s=(await save.boundingBox())!
   expect(Math.abs(c.y-s.y)).toBeLessThan(2)
   expect(Math.abs(c.height-s.height)).toBeLessThan(2)
   expect(c.width).toBeGreaterThan(65)
   expect(c.x+c.width).toBeLessThanOrEqual(s.x+1)
  }
 }
 await dialog.getByRole('button',{name:'취소',exact:true}).tap()
 await expect(dialog).not.toBeVisible()
})
