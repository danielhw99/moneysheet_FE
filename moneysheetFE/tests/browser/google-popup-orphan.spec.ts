import {test,expect as baseExpect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'
const expect=baseExpect.configure({timeout:process.env.MONEYSHEET_PLAYWRIGHT_WS_ENDPOINT?60000:5000})
for(const live of [false,true])test(`callback enters app when parent is ${live?'closed after return':'missing'}`,async({page,context})=>{
 await context.addInitScript(id=>{
  localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
  sessionStorage.setItem('moneysheet:google-popup:v1',JSON.stringify({id:'orphan-test',createdAt:Date.now(),returnType:'login'}))
 },profile.id)
 await context.route('**/api/v{1,2}/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path.endsWith('/google/status'))return route.fulfill({json:{enabled:true,status:'idle',email:null,emailVerificationRequired:false}})
  const response=financeResponse(route.request().url());return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 let callback=page
 if(live){
  await page.goto('/');const opened=page.waitForEvent('popup');await page.evaluate(()=>window.open('/?google=login','_blank'));callback=await opened
  await expect(callback.getByRole('status')).toHaveText('Google 확인을 마쳤어요. 원래 창으로 돌아가 주세요.');await page.close()
 }else await page.goto('/?google=login')
 await expect(callback.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible()
 expect(await callback.evaluate(()=>sessionStorage.getItem('moneysheet:google-popup:v1'))).toBeNull()
})
