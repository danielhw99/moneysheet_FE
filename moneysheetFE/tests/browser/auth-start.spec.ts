import {test,expect} from '@playwright/test'

test('public start keeps the logo and centered actions usable across themes, fonts and mobile sizes',async({page})=>{
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/api/v1/auth/csrf')return route.fulfill({json:{token:'fixture',headerName:'X-CSRF-TOKEN'}})
  if(path==='/api/v1/auth/google/status')return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  return route.fulfill({status:401,json:{code:'UNAUTHENTICATED',message:'Login required',fieldErrors:[]}})
 })
 for(const theme of ['light','dark','retro']){
  await page.addInitScript(theme=>localStorage.setItem('moneysheet.theme',theme),theme)
  await page.goto('/')
  const start=page.getByRole('main',{name:'머니시트 시작'})
  await expect(start).toBeVisible();await expect(start.getByRole('button')).toHaveCount(2);await expect(start.getByRole('img')).toBeVisible()
  await expect(page.getByLabel('이메일',{exact:true})).toHaveCount(0)
  await page.setViewportSize({width:320,height:568})
  for(const size of [-2,3]){
   await page.evaluate(size=>document.documentElement.style.setProperty('--font-size-adjustment',size+'px'),size)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
   for(const name of ['회원가입','로그인']){
    const button=start.getByRole('button',{name,exact:true});await expect(button).toBeInViewport();const rect=await button.boundingBox();expect(rect!.height).toBeGreaterThanOrEqual(52)
   }
   const logo=await start.getByRole('img').boundingBox(),signup=await start.getByRole('button',{name:'회원가입'}).boundingBox();expect(logo!.y+logo!.height).toBeLessThan(signup!.y)
   const layout=await start.evaluate(el=>{const style=getComputedStyle(el),actions=el.querySelector('.auth-start-actions')!.getBoundingClientRect(),logo=el.querySelector('img')!.getBoundingClientRect(),frame=el.getBoundingClientRect();return {width:actions.width,innerWidth:el.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),center:actions.x+actions.width/2,frameCenter:frame.x+frame.width/2,actionY:actions.y+actions.height/2,targetY:(logo.y+logo.height/2+frame.bottom)/2}})
   expect(layout.width/layout.innerWidth).toBeCloseTo(.85,2);expect(Math.abs(layout.center-layout.frameCenter)).toBeLessThan(1);expect(Math.abs(layout.actionY-layout.targetY)).toBeLessThan(45)
  }
  await start.getByRole('button',{name:'회원가입'}).tap();await expect(page.getByRole('dialog',{name:'이용약관에 동의해 주세요.'})).toBeVisible();await page.touchscreen.tap(2,2)
  await page.getByRole('button',{name:'로그인',exact:true}).tap();await page.getByRole('button',{name:'메일주소로 로그인',exact:true}).tap();await expect(page.getByLabel('이메일',{exact:true})).toBeVisible();await page.getByRole('button',{name:'뒤로가기',exact:true}).tap();await expect(page.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeVisible();await page.getByRole('button',{name:'계속 사용',exact:true}).tap();await expect(page.getByLabel('이메일',{exact:true})).toBeVisible()
 }
})
