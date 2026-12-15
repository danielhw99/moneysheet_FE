import {test,expect} from '@playwright/test'
test('signup consent is centered, directly selectable and cancelable on mobile themes',async({page})=>{
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/api/v1/auth/csrf')return route.fulfill({json:{token:'fixture',headerName:'X-CSRF-TOKEN'}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
 })
 for(const theme of ['light','dark','retro']){
  await page.addInitScript(theme=>localStorage.setItem('moneysheet.theme',theme),theme);await page.goto('/');await page.setViewportSize({width:320,height:568})
  await page.evaluate(()=>document.documentElement.style.setProperty('--font-size-adjustment','3px'))
  const signup=page.getByRole('button',{name:'회원가입',exact:true});await signup.tap()
  const consent=page.getByRole('dialog',{name:'이용약관에 동의해 주세요.'}),next=consent.getByRole('button',{name:'동의하고 계속하기'})
  await expect(consent).toBeVisible();await expect(next).toBeDisabled()
  const heading=consent.getByRole('heading',{name:'이용약관에 동의해 주세요.'})
  await expect(heading).toBeFocused()
  expect(await heading.evaluate(element=>getComputedStyle(element).outlineStyle)).toBe('none')
  await page.keyboard.press('Tab')
  const all=consent.getByRole('checkbox',{name:'모두 동의합니다'})
  await expect(all).toBeFocused()
  expect(await all.evaluate(element=>getComputedStyle(element).outlineStyle)).not.toBe('none')
  const box=await consent.boundingBox();expect(Math.abs(box!.x+box!.width/2-160)).toBeLessThan(2);expect(Math.abs(box!.y+box!.height/2-284)).toBeLessThan(2)
  await consent.getByRole('link',{name:'이용약관 보기'}).tap()
  const legalDialog=page.getByRole('dialog',{name:'이용약관',exact:true});await expect(legalDialog).toBeVisible();await legalDialog.getByRole('button',{name:'닫기'}).tap()
  await expect(consent.getByRole('checkbox',{name:'이용약관 동의 (필수)'})).not.toBeChecked()
  await consent.getByRole('checkbox',{name:'모두 동의합니다'}).tap()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(consent.getByRole('checkbox',{name:/만 14세/})).toBeChecked();await expect(next).toBeEnabled();await next.tap()
  await expect(consent).toHaveCount(0);await expect(page.getByLabel('이메일',{exact:true})).toBeVisible();await expect(page.getByRole('checkbox',{name:/만 14세/})).toHaveCount(0)
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await expect(page.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeVisible();await page.getByRole('button',{name:'계속 사용',exact:true}).tap();await expect(page.getByLabel('이메일',{exact:true})).toBeVisible();await page.goto('/');await signup.tap();await expect(next).toBeDisabled();await page.touchscreen.tap(2,2);await expect(consent).toHaveCount(0);await expect(signup).toBeFocused()
 }
})
