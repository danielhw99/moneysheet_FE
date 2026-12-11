import { expect, test } from '@playwright/test'

test('public policy and deletion request remain accessible without signing in',async({page})=>{
 await page.goto('/privacy/')
 await expect(page.getByRole('heading',{level:1,name:'개인정보처리방침'})).toBeVisible()
 await expect(page.getByText(/MoneySheet 운영자 이형욱/)).toBeVisible()
 await page.getByRole('link',{name:'계정 및 데이터 삭제',exact:true}).click()
 await expect(page.getByRole('heading',{level:1,name:'MoneySheet 계정 및 데이터 삭제 요청'})).toBeVisible()
 await expect(page.getByRole('link',{name:'계정 및 데이터 삭제 요청 이메일 보내기'})).toHaveAttribute('href',/^mailto:moneysheet\.site@gmail\.com\?/)
 await expect(page.getByText(/비밀번호·인증 코드·신분증 사본·금융 기록은 보내지 마세요/)).toBeVisible()
})

test('login renders Korean and Latin text using same-origin fonts',async({page})=>{
 const external:string[]=[],fonts:string[]=[],authRequests:string[]=[],unexpected:string[]=[]
 // This visual test must not depend on a locally running backend or real session.
 await page.route('http://127.0.0.1:18444/api/v1/**',async route=>{
  const path=new URL(route.request().url()).pathname
  authRequests.push(path)
  if(path==='/api/v1/auth/csrf'){
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({token:'test-csrf',headerName:'X-CSRF-TOKEN'})})
  }else if(path==='/api/v1/auth/google/status'){
   await route.fulfill({status:200,json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  }else if(path==='/api/v1/me'||path==='/api/v1/auth/session'){
   await route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'UNAUTHENTICATED',message:'로그인이 필요합니다.',fieldErrors:[],traceId:'test-only'})})
  }else{unexpected.push(path);await route.abort()}
 })
 page.on('request',request=>{
  const url=request.url()
  if(/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url))external.push(url)
  if(request.resourceType()==='font')fonts.push(url)
 })
 await page.goto('/')
 await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'메일주소로 로그인',exact:true}).tap()
 await expect(page.getByLabel('이메일',{exact:true})).toBeVisible()
 await expect(page.getByRole('link',{name:'공개 개인정보처리방침'})).toHaveAttribute('href','/privacy/')
 await expect(page.getByRole('link',{name:'공개 이용약관'})).toHaveAttribute('href','/terms/')
 await page.evaluate(()=>document.fonts.ready)
 expect(fonts.length).toBeGreaterThan(0)
 expect(fonts.every(url=>new URL(url).origin===new URL(page.url()).origin)).toBe(true)
 expect(external).toEqual([])
 expect(unexpected).toEqual([])
 expect(authRequests).toEqual(expect.arrayContaining(['/api/v1/me','/api/v1/auth/csrf','/api/v1/auth/session']))
})

test('all public legal URL variants return the legal body and support large mobile text',async({page})=>{
 for(const [path,title] of [['privacy','개인정보처리방침'],['terms','이용약관'],['account-deletion','MoneySheet 계정 및 데이터 삭제 요청']]){
  for(const suffix of ['','/','/index.html']){
   const response=await page.request.get('/'+path+suffix)
   expect(response.status()).toBe(200)
   expect(await response.text()).toContain('<h1>'+title+'</h1>')
  }
 }
 await page.setViewportSize({width:320,height:568})
 await page.goto('/privacy/')
 await expect(page.getByRole('heading',{level:1,name:'개인정보처리방침'})).toBeVisible()
 await page.evaluate(()=>document.body.style.fontSize='19px')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await expect(page.getByText(/개인정보 보호책임자: 이형욱/)).toBeAttached()
 await expect(page.getByRole('link',{name:'MoneySheet 홈'})).toHaveAttribute('href','/')
})
