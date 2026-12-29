import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

test.beforeEach(async({page})=>{
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('**/api/v{1,2}/**',async route=>{
  const request=route.request(),path=new URL(request.url()).pathname
  if(path.endsWith('/auth/google/status'))return route.fulfill({json:{enabled:false,status:'idle',email:null,emailVerificationRequired:false}})
  const r=financeResponse(request.url());return route.fulfill({status:r.status,contentType:'application/json',body:await r.text()})
 })
 await page.goto('/')
 await page.getByRole('button',{name:'빠른 작성'}).tap();await page.getByRole('button',{name:'내역 작성'}).tap()
 await page.getByLabel('지출 금액',{exact:true}).fill('1200')
 await page.getByRole('combobox',{name:'결제수단',exact:true}).tap();await page.getByRole('option',{name:'현금',exact:true}).tap()
})

test('한글 조합 중 Enter는 제출하지 않고 저장을 누르면 마지막 글자까지 한 번만 전송한다',async({page})=>{
 const drafts:unknown[]=[]
 await page.route('**/transactions',async route=>{
  const request=route.request()
  if(request.method()!=='POST')return route.fallback()
  const draft=request.postDataJSON()
  drafts.push(draft)
  return route.fulfill({status:201,json:{id:'91',...draft}})
 })
 const content=page.getByLabel('내용',{exact:true})
 await content.fill('점심')
 await content.dispatchEvent('compositionstart')
 await content.press('Enter')
 await expect(content).toBeEditable()
 expect(drafts).toHaveLength(0)
 await page.keyboard.insertText('값')
 await page.getByRole('button',{name:'저장',exact:true}).tap()
 await expect(page.getByRole('status',{name:'알림'})).toHaveText('저장을 성공했습니다')
 await expect(content).toHaveCount(0)
 expect(drafts).toEqual([expect.objectContaining({title:'점심값',amount:1200,direction:'expense',paymentMethodId:'3'})])
})

test('record failure Toast preserves input and retry succeeds with the same request key',async({page})=>{
 const keys:(string|undefined)[]=[]
 await page.route('**/transactions',async route=>{
  const request=route.request()
  if(request.method()!=='POST')return route.fallback()
  keys.push(request.headers()['idempotency-key'])
  if(keys.length===1)return route.fulfill({status:503,json:{code:'TEMPORARY_FAILURE',message:'시험용 저장 오류',fieldErrors:[]}})
  return route.fulfill({status:201,json:{id:'91',...request.postDataJSON()}})
 })
 await page.getByLabel('내용',{exact:true}).fill('시험 내역')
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

test('응답 유실 후 동일한 내역을 재시도하면 최초 요청 키와 입력을 유지한다',async({page})=>{
 const attempts:{key:string;body:unknown}[]=[]
 await page.route('**/transactions',async route=>{
  const req=route.request()
  if(req.method()!=='POST')return route.fallback()
  attempts.push({key:req.headers()['idempotency-key'],body:req.postDataJSON()})
  if(attempts.length===1)return route.abort('connectionreset')
  return route.fulfill({status:201,json:{id:'92',...req.postDataJSON()}})
 })
 const content=page.getByLabel('내용',{exact:true})
 await content.fill('교통비')
 const save=page.getByRole('button',{name:'저장',exact:true})
 await save.tap()
 await expect(page.getByRole('alert')).toContainText('연결')
 await expect(content).toHaveValue('교통비')
 expect(attempts).toHaveLength(1)
 await save.tap()
 await expect(content).toHaveCount(0)
 expect(attempts).toHaveLength(2)
 expect(attempts[0].key).toBeTruthy()
 expect(attempts[1]).toEqual(attempts[0])
})
