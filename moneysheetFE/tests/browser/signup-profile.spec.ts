import {test,expect} from '@playwright/test'
test('signup profile completes one account, uploads its photo with fresh CSRF and enters the app',async({page})=>{
 let signupWrites=0,photos=0,csrf=0,signupCsrf='',avatarCsrf='',signedIn=false
 const profile={id:'777',email:'person@example.com',nickname:'Person'}
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  if(path==='/api/v1/auth/csrf')return route.fulfill({json:{token:'token-'+(++csrf),headerName:'X-CSRF-TOKEN'}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  if(path==='/api/v1/auth/email-verifications')return route.fulfill({json:{challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60}})
  if(path==='/api/v1/auth/email-verifications/confirmation')return route.fulfill({json:{verificationToken:'A'.repeat(43),expiresAt:new Date(Date.now()+600000).toISOString()}})
  if(path==='/api/v1/auth/signup'){signupWrites++;signupCsrf=request.headers()['x-csrf-token'];expect(request.postDataJSON()).toMatchObject({email:profile.email,nickname:profile.nickname,termsAgreed:true,privacyAgreed:true,ageConfirmed:true});signedIn=true;return route.fulfill({status:201,json:profile})}
  if(path==='/api/v1/me/avatar'&&request.method()==='PUT'){photos++;avatarCsrf=request.headers()['x-csrf-token'];return route.fulfill({json:{...profile,avatarUrl:'/api/v1/me/avatar?v='+'a'.repeat(32)}})}
  if(path==='/api/v1/me'&&signedIn)return route.fulfill({json:profile})
  if(path==='/api/v1/me'||path==='/api/v1/auth/session')return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  return route.fulfill({status:503,json:{code:'SERVER',message:'Fixture only',fieldErrors:[]}})
 })
 await page.goto('/');await page.setViewportSize({width:320,height:568});await page.evaluate(()=>document.documentElement.style.setProperty('--font-size-adjustment','3px'))
 await page.getByRole('button',{name:'회원가입',exact:true}).tap();const consent=page.getByRole('dialog');await consent.getByRole('checkbox',{name:'모두 동의합니다'}).tap();await consent.getByRole('button',{name:'동의하고 계속하기'}).tap()
 await page.getByLabel('이메일',{exact:true}).fill(profile.email);await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap();await page.getByLabel('인증번호',{exact:true}).fill('012345');await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap();await expect(page.getByText('이메일 인증이 완료됐어요.')).toBeVisible()
 await page.getByLabel('비밀번호',{exact:true}).fill('password1234');await page.getByLabel('비밀번호 확인',{exact:true}).fill('password1234');await page.getByRole('button',{name:'다음',exact:true}).tap()
 await expect(page.getByRole('heading',{name:'프로필 편집'})).toBeVisible();await expect(page.getByRole('button',{name:'가입 완료'})).toBeDisabled()
 await page.getByLabel('닉네임',{exact:true}).fill(profile.nickname)
 await page.getByLabel('프로필 사진 파일').setInputFiles({name:'photo.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','base64')})
 await expect(page.getByRole('img',{name:'프로필 사진',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await expect(page.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeVisible();await page.getByRole('button',{name:'계속 사용',exact:true}).tap();await expect(page.getByLabel('닉네임',{exact:true})).toHaveValue(profile.nickname);await expect(page.getByRole('img',{name:'프로필 사진',exact:true})).toBeVisible()
 for(const theme of ['light','dark','retro'])for(const size of [-2,3]){
  await page.evaluate(({theme,size})=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment',size+'px')},{theme,size})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  const nickname=await page.getByLabel('닉네임',{exact:true}).boundingBox();expect(nickname!.x).toBeGreaterThanOrEqual(0);expect(nickname!.x+nickname!.width).toBeLessThanOrEqual(320)
  await page.getByRole('button',{name:'가입 완료'}).scrollIntoViewIfNeeded();const button=await page.getByRole('button',{name:'가입 완료'}).boundingBox();expect(button!.y+button!.height).toBeLessThanOrEqual(568)
 }
 await page.getByRole('button',{name:'가입 완료'}).tap();await expect(page.locator('.signup-profile-screen')).toHaveCount(0);await expect(page.locator('.auth-start')).toHaveCount(0)
 expect(signupWrites).toBe(1);expect(photos).toBe(1);expect(avatarCsrf).not.toBe(signupCsrf);expect(avatarCsrf).toMatch(/^token-/)
})
