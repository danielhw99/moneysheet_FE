import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

test('record failure Toast preserves input and retry succeeds with the same request key',async({page})=>{
 const keys:(string|undefined)[]=[]
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  if(path.endsWith('/transactions')&&request.method()==='POST'){
   keys.push(request.headers()['idempotency-key'])
   if(keys.length===1)return route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE',message:'시험용 저장 오류',fieldErrors:[]}})
   return route.fulfill({status:201,json:{id:'91',...request.postDataJSON()}})
  }
  const r=financeResponse(request.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'빠른 작성'}).tap();await page.getByRole('button',{name:'내역 작성'}).tap()
 await page.getByLabel('내용',{exact:true}).fill('시험 내역')
 await page.getByLabel('지출 금액',{exact:true}).fill('1200')
 await page.getByRole('combobox',{name:'결제수단',exact:true}).tap();await page.getByRole('option',{name:'현금',exact:true}).tap()
 await page.getByRole('button',{name:'저장',exact:true}).tap()
 await expect(page.getByRole('status',{name:'알림'})).toHaveText('저장을 실패했습니다')
 await expect(page.getByRole('alert')).toHaveText('시험용 저장 오류')
 await expect(page.getByLabel('내용',{exact:true})).toHaveValue('시험 내역')
 await page.getByRole('button',{name:'저장',exact:true}).tap()
 await expect(page.getByRole('status',{name:'알림'})).toHaveText('저장을 성공했습니다')
 const offset = await page.getByRole('status',{name:'알림'}).evaluate(node=>{
  const rect=node.getBoundingClientRect()
  return Math.max(Math.abs(rect.left+rect.width/2-innerWidth/2),Math.abs(rect.top+rect.height/2-innerHeight/2))
 })
 expect(offset).toBeLessThanOrEqual(1)
 expect(keys).toHaveLength(2);expect(keys[0]).toBeTruthy();expect(keys[1]).toBe(keys[0])
 await expect(page.getByLabel('내용',{exact:true})).toHaveCount(0)
 await page.screenshot({path:'test-results/record-save-success-toast.png'})
})
