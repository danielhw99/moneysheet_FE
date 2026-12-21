import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
test('email login keeps fields across the recovery screen and sends rememberMe once',async({page})=>{
 let authenticated=false,writes=0,body:Record<string,unknown>|undefined
 await page.addInitScript(()=>{localStorage.setItem('moneysheet:onboarding:v1:1','done');localStorage.setItem('moneysheet:onboarding:v1:1:welcome','seen')})
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const p=new URL(route.request().url()).pathname
  if(p==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  if(p==='/api/v1/auth/login'){writes++;body=route.request().postDataJSON();authenticated=true;return route.fulfill({json:profile})}
  if(p==='/api/v1/auth/session'||p==='/api/v1/me'&&!authenticated)return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  const response=financeResponse(route.request().url());return route.fulfill({status:response.status,body:await response.text(),contentType:'application/json'})
 })
 await page.goto('/');await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'메일주소로 로그인'}).tap()
 const inputBorders=await page.locator('.email-login-card input').evaluateAll(inputs=>inputs.map(input=>getComputedStyle(input).borderTopWidth));expect(inputBorders).toEqual(['0px','0px'])
 const footer=await page.locator('.auth-legal-links').boundingBox();expect(footer!.y+footer!.height).toBeGreaterThan((page.viewportSize()?.height??0)-64)
 await page.getByLabel('이메일',{exact:true}).fill(profile.email);await page.getByLabel('비밀번호',{exact:true}).fill(' password1234 ');await expect(page.getByRole('checkbox',{name:'로그인 유지'})).toHaveCount(0);await page.getByRole('button',{name:'비밀번호 찾기',exact:true}).tap();await expect(page.getByRole('heading',{name:'비밀번호 찾기'})).toBeVisible();await expect(page.getByLabel('이메일 주소',{exact:true})).toHaveValue(profile.email);await expect(page.getByRole('button',{name:'인증번호 받기'})).toBeDisabled();for(const theme of ['light','dark','retro']){await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await expect(page.getByRole('button',{name:'뒤로가기',exact:true})).toBeVisible();await page.screenshot({path:'test-results/password-reset-'+theme+'.png'});}await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await expect(page.getByLabel('비밀번호',{exact:true})).toHaveValue(' password1234 ')
 for(const theme of ['light','dark','retro'])for(const size of [-2,3]){await page.evaluate(({theme,size})=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment',size+'px')},{theme,size});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)}
 await page.getByRole('button',{name:'로그인',exact:true}).tap();await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible();expect(writes).toBe(1);expect(body).toEqual({email:profile.email,password:' password1234 ',rememberMe:true})
})
test('Google profile Back cancels its server flow before returning to the first choice',async({page})=>{
 let cancelled=false,cancels=0
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const p=new URL(route.request().url()).pathname
  if(p==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:cancelled?'idle':'signup_required',email:cancelled?null:'google@example.com',emailVerificationRequired:false,name:'Google User'}})
  if(p==='/api/v1/auth/google/cancel'){cancels++;cancelled=true;return route.fulfill({status:204})}
  if(p==='/api/v1/me'||p==='/api/v1/auth/session')return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
  const response=financeResponse(route.request().url());return route.fulfill({status:response.status,body:await response.text(),contentType:'application/json'})
 })
 await page.goto('/?google=login');await page.getByRole('checkbox',{name:'모두 동의합니다'}).check();await page.getByRole('button',{name:'동의하고 계속하기'}).tap();await expect(page.getByRole('textbox',{name:'닉네임'})).toHaveValue('Google User');await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await expect(page.getByRole('main',{name:'머니시트 시작'})).toBeVisible();expect(cancels).toBe(1);expect(new URL(page.url()).searchParams.has('google')).toBe(false)
})
test('account rows keep Google unlink inside a password-confirmed dialog',async({page})=>{
 await page.addInitScript(()=>{localStorage.setItem('moneysheet:onboarding:v1:1','done');localStorage.setItem('moneysheet:onboarding:v1:1:welcome','seen')})
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const p=new URL(route.request().url()).pathname
  if(p==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  if(p==='/api/v1/me/authentication-methods')return route.fulfill({json:{passwordEnabled:true,googleLinked:true,googleEmail:'google@example.com'}})
  const response=financeResponse(route.request().url());return route.fulfill({status:response.status,body:await response.text(),contentType:'application/json'})
 })
 await page.goto('/');await page.getByRole('button',{name:'MY',exact:true}).tap();await page.getByRole('button',{name:'계정관리',exact:true}).tap();await expect(page.getByRole('button',{name:/이메일 주소 변경/}).getByText(profile.email,{exact:true})).toBeVisible();await page.getByRole('button',{name:/이메일 주소 변경/}).tap();await expect(page.getByRole('textbox',{name:'새 이메일 주소',exact:true})).toBeVisible();await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();
 const positions=await page.locator('.account-method-row:not([inert] *)').evaluateAll(rows=>rows.map(row=>{const rect=row.getBoundingClientRect();return {top:rect.top,bottom:rect.bottom}}));expect(positions).toHaveLength(3);for(let i=1;i<positions.length;i++)expect(Math.abs(positions[i].top-positions[i-1].bottom)).toBeLessThan(1);
 await expect(page.getByRole('button',{name:'Google 연결 정보',exact:true})).toContainText(profile.nickname);await page.getByRole('button',{name:'Google 연결 정보',exact:true}).tap();await expect(page.getByRole('dialog')).toHaveText(/google@example.com/);await page.getByRole('button',{name:'Google 연결 해제',exact:true}).tap();await expect(page.getByRole('button',{name:'연결 해제'})).toBeDisabled();await page.getByRole('button',{name:'닫기',exact:true}).tap();await expect(page.getByRole('button',{name:'Google 연결 정보',exact:true})).toBeFocused()
})
