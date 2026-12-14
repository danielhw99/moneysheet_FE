import {test,expect} from '@playwright/test'
test('email signup keeps verified input when returning from the nickname step',async({page})=>{
 let signupWrites=0
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/api/v1/auth/csrf')return route.fulfill({json:{token:'fixture',headerName:'X-CSRF-TOKEN'}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  if(path==='/api/v1/auth/email-verifications')return route.fulfill({json:{challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60}})
  if(path==='/api/v1/auth/email-verifications/confirmation')return route.fulfill({json:{verificationToken:'A'.repeat(43),expiresAt:new Date(Date.now()+600000).toISOString()}})
  if(path==='/api/v1/auth/signup')signupWrites++
  return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
 })
 for(const theme of ['light','dark','retro']){
  await page.addInitScript(theme=>localStorage.setItem('moneysheet.theme',theme),theme);await page.goto('/');await page.setViewportSize({width:320,height:568});await page.evaluate(()=>document.documentElement.style.setProperty('--font-size-adjustment','3px'))
  await page.getByRole('button',{name:'회원가입',exact:true}).tap();const consent=page.getByRole('dialog');await consent.getByRole('checkbox',{name:'모두 동의합니다'}).tap();await consent.getByRole('button',{name:'동의하고 계속하기'}).tap()
  const email=page.getByLabel('이메일',{exact:true}),next=page.getByRole('button',{name:'다음',exact:true})
  await expect(next).toBeDisabled();await expect(page.getByLabel('닉네임',{exact:true})).toHaveCount(0)
  await email.fill('person@example.com');const request=page.getByRole('button',{name:'인증번호 받기',exact:true})
  const emailBox=await email.boundingBox(),buttonBox=await request.boundingBox();expect(buttonBox!.x).toBeGreaterThan(emailBox!.x+emailBox!.width-1);expect(Math.abs(buttonBox!.y+buttonBox!.height-emailBox!.y-emailBox!.height)).toBeLessThan(2)
  await request.tap();await page.getByLabel('인증번호',{exact:true}).fill('012345');await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap();await expect(page.getByText('이메일 인증이 완료됐어요.')).toBeVisible()
  await page.getByLabel('비밀번호',{exact:true}).fill('password1234');await page.getByLabel('비밀번호 확인',{exact:true}).fill('password1234');await expect(next).toBeEnabled()
  await expect(page.getByRole('button',{name:'Google로 시작하기'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await next.tap();await expect(page.getByLabel('닉네임',{exact:true})).toBeVisible();expect(signupWrites).toBe(0)
  await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await expect(email).toHaveValue('person@example.com');await expect(page.getByLabel('비밀번호',{exact:true})).toHaveValue('password1234');await expect(next).toBeEnabled();await expect(page.getByText('이메일 인증이 완료됐어요.')).toBeVisible()
 }
})
