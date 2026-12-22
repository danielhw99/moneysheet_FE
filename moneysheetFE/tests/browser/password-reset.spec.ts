import {test,expect,type Page} from '@playwright/test'

async function install(page:Page){
 let requests=0,confirmations=0,completions=0,expiresAt='',completionStatus=204
 const bodies:{path:string;body:unknown}[]=[]
 await page.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  if(path.endsWith('/csrf'))return route.fulfill({json:{token:'test',headerName:'X-CSRF-TOKEN'}})
  if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  if(path.endsWith('/auth/password-resets')){
   requests++;bodies.push({path,body:request.postDataJSON()})
   const now=await page.evaluate(()=>Date.now());expiresAt=new Date(now+600000).toISOString()
   return route.fulfill({json:{challengeId:'11111111-1111-4111-8111-'+requests.toString(16).padStart(12,'0'),expiresAt,resendAfterSeconds:60}})
  }
  if(path.endsWith('/password-resets/confirmations')){
   confirmations++;bodies.push({path,body:request.postDataJSON()})
   if(request.postDataJSON().code!=='001234')return route.fulfill({status:400,json:{code:'VALIDATION',message:'invalid'}})
   return route.fulfill({json:{verificationToken:'a'.repeat(43),expiresAt}})
  }
  if(path.endsWith('/password-resets/completion')){completions++;return completionStatus===204?route.fulfill({status:204}):route.fulfill({status:completionStatus,headers:{'Retry-After':'12'},json:{code:completionStatus===429?'RATE_LIMITED':'HTTP_ERROR',message:'unavailable'}})}
  return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required'}})
 })
 return {bodies,setCompletionStatus:(value:number)=>{completionStatus=value},counts:()=>({requests,confirmations,completions})}
}
async function open(page:Page){
 await page.goto('/')
 await page.getByRole('button',{name:'로그인',exact:true}).tap()
 await page.getByRole('button',{name:'메일주소로 로그인'}).tap()
 await page.getByLabel('이메일',{exact:true}).fill('person@example.com')
 await page.getByLabel('비밀번호',{exact:true}).fill('keep password')
 await page.getByRole('button',{name:'비밀번호 찾기',exact:true}).tap()
 await page.getByRole('button',{name:'인증번호 받기',exact:true}).tap()
}
test('requests, corrects codes, resends a new challenge and returns through address editing',async({page})=>{
 const state=await install(page);await page.clock.install();await open(page)
 await expect(page.getByRole('heading',{name:'이메일을 확인해 주세요.'})).toBeVisible()
 await expect(page.getByRole('status')).toContainText('등록된 이메일 계정이라면')
 await page.getByLabel('인증번호',{exact:true}).fill('111111')
 await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await expect(page.getByRole('alert')).toContainText('올바르지 않거나 만료')
 await expect(page.getByLabel('인증번호',{exact:true})).toHaveValue('111111')
 await page.clock.fastForward(61000)
 await page.getByRole('button',{name:'인증번호 다시 받기',exact:true}).tap()
 await expect(page.getByLabel('인증번호',{exact:true})).toHaveValue('')
 await page.getByLabel('인증번호',{exact:true}).fill('001234')
 await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await expect(page.getByRole('heading',{name:'새 비밀번호를 설정해 주세요.'})).toBeVisible()
 await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toBeDisabled()
 await page.getByLabel('새 비밀번호',{exact:true}).fill('NewPassword123');await page.getByLabel('비밀번호 확인',{exact:true}).fill('NewPassword123');await expect(page.getByRole('status')).toContainText('비밀번호가 일치해요.');await page.screenshot({path:'test-results/password-reset-new-password.png'});expect(state.counts()).toEqual({requests:2,confirmations:2,completions:0})
 expect(state.bodies.filter(w=>w.path.endsWith('/confirmations')).map(w=>(w.body as {challengeId:string}).challengeId)).toEqual(['11111111-1111-4111-8111-000000000001','11111111-1111-4111-8111-000000000002'])
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await expect(page.getByLabel('인증번호',{exact:true})).toHaveValue('')
 await expect(page.getByRole('button',{name:'이메일 주소 수정',exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await expect(page.getByLabel('이메일 주소',{exact:true})).toHaveValue('person@example.com')
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await expect(page.getByLabel('비밀번호',{exact:true})).toHaveValue('keep password')
})
test('code expiry and small themed screens preserve access without completing a reset',async({page})=>{
 const state=await install(page);await page.clock.install();await page.setViewportSize({width:320,height:568});await open(page)
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await page.getByLabel('인증번호',{exact:true}).fill('001234')
  await page.getByRole('button',{name:'인증번호 지우기',exact:true}).tap()
  await expect(page.getByLabel('인증번호',{exact:true})).toHaveValue('')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.getByRole('button',{name:'인증번호 확인',exact:true}).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button',{name:'인증번호 확인',exact:true})).toBeInViewport()
  await page.screenshot({path:'test-results/password-reset-code-'+theme+'.png'})
 }
 await page.clock.fastForward(601000)
 await expect(page.getByText('인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.')).toBeVisible()
 await expect(page.getByRole('button',{name:'인증번호 확인',exact:true})).toBeDisabled()
 expect(state.counts()).toEqual({requests:1,confirmations:0,completions:0})
})

test('new password fields support clear, visibility, themed small screens and proof expiry',async({page})=>{
 const state=await install(page);await page.clock.install();await page.setViewportSize({width:320,height:568});await open(page)
 await page.getByLabel('인증번호',{exact:true}).fill('001234');await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await expect(page.getByRole('heading',{name:'새 비밀번호를 설정해 주세요.'})).toBeVisible()
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await page.getByLabel('새 비밀번호',{exact:true}).fill('NewPassword123')
  await page.getByLabel('비밀번호 확인',{exact:true}).fill('MismatchPassword1')
  await page.getByRole('heading',{name:'새 비밀번호를 설정해 주세요.'}).tap()
  await expect(page.getByText('비밀번호가 일치하지 않아요.')).toBeVisible()
  await page.getByLabel('비밀번호 확인',{exact:true}).fill('NewPassword123')
  await expect(page.getByRole('status')).toContainText('비밀번호가 일치해요.')
  await page.getByRole('button',{name:'새 비밀번호 표시',exact:true}).tap()
  await expect(page.getByLabel('새 비밀번호',{exact:true})).toHaveAttribute('type','text')
  await page.getByRole('button',{name:'새 비밀번호 숨기기',exact:true}).tap()
  await page.getByRole('button',{name:'새 비밀번호 지우기',exact:true}).tap()
  await expect(page.getByLabel('새 비밀번호',{exact:true})).toHaveValue('')
  await expect(page.getByLabel('비밀번호 확인',{exact:true})).toHaveValue('NewPassword123')
  await page.getByLabel('새 비밀번호',{exact:true}).fill('NewPassword123')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.getByRole('button',{name:'비밀번호 변경',exact:true}).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toBeInViewport()
  await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toBeEnabled()
  await page.screenshot({path:'test-results/password-reset-new-'+theme+'.png'})
 }
 expect(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}).includes('NewPassword123'))).toBe(false)
 await page.clock.fastForward(601000)
 await expect(page.getByLabel('이메일 주소',{exact:true})).toHaveValue('person@example.com')
 await expect(page.getByLabel('새 비밀번호',{exact:true})).toHaveCount(0)
 expect(state.counts()).toEqual({requests:1,confirmations:1,completions:0})
})

test('completion returns to a clean login form without automatic login',async({page})=>{
 const state=await install(page);await open(page)
 await page.getByLabel('인증번호',{exact:true}).fill('001234')
 await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await page.getByLabel('새 비밀번호',{exact:true}).fill('NewPassword123')
 await page.getByLabel('비밀번호 확인',{exact:true}).fill('NewPassword123')
 await page.getByRole('button',{name:'비밀번호 변경',exact:true}).tap()
 await expect(page.getByRole('heading',{name:'비밀번호를 변경했어요.'})).toBeVisible()
 await expect(page.getByRole('status')).toContainText('모든 기기에서 로그아웃')
 await page.screenshot({path:'test-results/password-reset-completed.png'})
 expect(state.counts()).toEqual({requests:1,confirmations:1,completions:1})
 await page.getByRole('button',{name:'로그인으로 돌아가기'}).tap()
 await expect(page.getByLabel('비밀번호',{exact:true})).toHaveValue('')
 await expect(page.getByLabel('이메일',{exact:true})).toHaveValue('')
 await expect(page.getByRole('button',{name:'로그인',exact:true})).toBeDisabled()
 expect(await page.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}).includes('NewPassword123'))).toBe(false)
})

test('uncertain completion does not offer another save and returns to login',async({page})=>{
 const state=await install(page);state.setCompletionStatus(503);await open(page)
 await page.getByLabel('인증번호',{exact:true}).fill('001234');await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await page.getByLabel('새 비밀번호',{exact:true}).fill('NewPassword123');await page.getByLabel('비밀번호 확인',{exact:true}).fill('NewPassword123')
 await page.getByRole('button',{name:'비밀번호 변경',exact:true}).tap()
 await expect(page.getByRole('heading',{name:'변경 결과를 확인하지 못했어요.'})).toBeVisible()
 await expect(page.getByRole('button',{name:'비밀번호 변경',exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await expect(page.getByLabel('비밀번호',{exact:true})).toHaveValue('')
 expect(state.counts().completions).toBe(1)
})
test('completion cooldown keeps the password and allows one explicit retry',async({page})=>{
 const state=await install(page);state.setCompletionStatus(429);await page.clock.install();await open(page)
 await page.getByLabel('인증번호',{exact:true}).fill('001234');await page.getByRole('button',{name:'인증번호 확인',exact:true}).tap()
 await page.getByLabel('새 비밀번호',{exact:true}).fill('NewPassword123');await page.getByLabel('비밀번호 확인',{exact:true}).fill('NewPassword123')
 await page.getByRole('button',{name:'비밀번호 변경',exact:true}).tap()
 await expect(page.getByRole('button',{name:'12초 후 다시 시도',exact:true})).toBeDisabled()
 await expect(page.getByLabel('새 비밀번호',{exact:true})).toHaveValue('NewPassword123')
 state.setCompletionStatus(204);await page.clock.fastForward(12000)
 await page.getByRole('button',{name:'비밀번호 변경',exact:true}).tap()
 await expect(page.getByRole('heading',{name:'비밀번호를 변경했어요.'})).toBeVisible()
 expect(state.counts().completions).toBe(2)
})
