import {test,expect} from '@playwright/test'
import {financeResponse} from '../../src/test/financeFixtures'

test('login inputs keep theme colors when autofilled without hiding selection or focus',async({page,browserName})=>{
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/api/v1/me'||path==='/api/v1/auth/session')return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap()
 await page.getByRole('button',{name:'메일주소로 로그인'}).tap()
 const email=page.getByRole('textbox',{name:'이메일',exact:true}),password=page.getByLabel('비밀번호',{exact:true})
 await email.fill('fixture@example.com');await password.fill('fixture password')
 const cdp=browserName==='chromium'?await page.context().newCDPSession(page):null
 if(cdp){
  await cdp.send('DOM.enable');await cdp.send('CSS.enable')
  const {root}=await cdp.send('DOM.getDocument')
  for(const selector of ['input[name="email"]','input[name="password"]']){
   const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector})
   await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['autofill']})
  }
 }
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  for(const input of [email,password]){
   const colors=await input.evaluate(element=>{
    const style=getComputedStyle(element),card=getComputedStyle(element.closest('.email-login-card')!)
    return {fill:style.webkitTextFillColor,ink:card.color,card:card.backgroundColor,shadow:style.boxShadow,background:style.backgroundColor,caret:style.caretColor}
   })
   if(cdp){expect(colors.shadow).toContain(colors.card);expect(colors.fill).toBe(colors.ink);expect(colors.caret).toBe(colors.ink)}
  }
  await page.screenshot({path:`test-results/login-autofill-${browserName}-${theme}.png`})
  if(theme==='retro'){
   for(const field of [email,password]){
    await field.focus()
    await expect(field).toHaveCSS('border-top-width','0px')
    await expect(field).toHaveCSS('outline-style','none')
    await expect(page.locator('.email-login-card')).toHaveCSS('outline-style','solid')
    await expect(page.locator('.email-login-card')).toHaveCSS('outline-width','2px')
    if(!cdp)expect(await field.evaluate(el=>getComputedStyle(el).backgroundColor===getComputedStyle(el.closest('.email-login-card')!).backgroundColor)).toBe(true)
   }
  }
  await expect(email).toHaveValue('fixture@example.com');await expect(password).toHaveAttribute('type','password')
  await email.focus()
  expect(await page.locator('.email-login-card').evaluate(element=>getComputedStyle(element).outlineStyle)).not.toBe('none')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 // Selection remains visible through native rendering; no global selection reset is introduced.
 await password.focus();await password.evaluate((element:HTMLInputElement)=>element.setSelectionRange(0,7))
 expect(await password.evaluate((element:HTMLInputElement)=>element.selectionEnd!-element.selectionStart!)).toBe(7)
 await page.getByRole('button',{name:'비밀번호 표시',exact:true}).tap()
 await expect(password).toHaveAttribute('type','text');await expect(password).toHaveValue('fixture password')
 await expect(email).toHaveAttribute('autocomplete','email');await expect(password).toHaveAttribute('autocomplete','current-password')
 await cdp?.detach()
})
