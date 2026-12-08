import { expect, test } from '@playwright/test'

test('public policy and deletion request remain accessible without signing in',async({page})=>{
 await page.goto('/privacy/')
 await expect(page.getByRole('heading',{level:1,name:'개인정보처리방침'})).toBeVisible()
 await expect(page.getByText(/MoneySheet 개발자 danielhw99는/)).toBeVisible()
 await page.getByRole('link',{name:'계정 및 데이터 삭제',exact:true}).click()
 await expect(page.getByRole('heading',{level:1,name:'MoneySheet 계정 및 데이터 삭제 요청'})).toBeVisible()
 await expect(page.getByRole('link',{name:'계정 및 데이터 삭제 요청 이메일 보내기'})).toHaveAttribute('href',/^mailto:moneysheet\.site@gmail\.com\?/)
 await expect(page.getByText(/비밀번호·인증 코드·신분증 사본·금융 기록은 보내지 마세요/)).toBeVisible()
})

test('login renders Korean and Latin text using same-origin fonts',async({page})=>{
 const external:string[]=[],fonts:string[]=[]
 page.on('request',request=>{
  const url=request.url()
  if(/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url))external.push(url)
  if(request.resourceType()==='font')fonts.push(url)
 })
 await page.goto('/')
 await expect(page.getByLabel('이메일',{exact:true})).toBeVisible()
 await page.evaluate(()=>document.fonts.ready)
 expect(fonts.length).toBeGreaterThan(0)
 expect(fonts.every(url=>new URL(url).origin===new URL(page.url()).origin)).toBe(true)
 expect(external).toEqual([])
})
