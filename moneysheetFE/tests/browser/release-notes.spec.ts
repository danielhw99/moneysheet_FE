import { test, expect } from '@playwright/test'
import {readFileSync} from 'node:fs'
const currentVersion:string=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).version
import { financeResponse, profile } from '../../src/test/financeFixtures'

test('release notes open through app information, switch versions and return with MY selected',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message))
 await page.addInitScript(id=>localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done'),profile.id)
 await page.route('http://127.0.0.1:18444/api/v{1,2}/**',async route=>{
  const response=financeResponse(route.request().url())
  await route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}))
 await page.goto('/',{waitUntil:'domcontentloaded'})
 await page.getByRole('button',{name:'MY',exact:true}).tap()
 await page.getByRole('button',{name:'설정',exact:true}).tap()
 await page.getByRole('button',{name:'앱 정보',exact:true}).tap()
 await page.getByRole('button',{name:'패치노트',exact:true}).tap()
 await expect(page.getByRole('article',{name:currentVersion+' 변경사항'})).toBeVisible()
 await page.getByRole('button',{name:'1.13.2',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.13.2 변경사항'})).toContainText('저장')
 await page.getByRole('button',{name:'1.12.2',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.12.2 변경사항'})).toContainText('종료 확인')
 await page.getByRole('button',{name:'1.12.1',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.12.1 변경사항'})).toContainText('X 버튼')
 await page.getByRole('button',{name:'1.12.0',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.12.0 변경사항'})).toContainText('기능별 사용 가이드 목록')
 await page.getByRole('button',{name:'1.11.0',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.11.0 변경사항'})).toContainText('로그인 유지 기간')
 await page.getByRole('button',{name:'1.10.0',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.10.0 변경사항'})).toContainText('가입 완료 후 바로 로그인')
 await page.getByRole('button',{name:'1.9.0',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.9.0 변경사항'})).toContainText('Google 계정으로 회원가입하고 로그인')
 await page.getByRole('button',{name:'1.7.0',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.7.0 변경사항'})).toContainText('홍보 배너')
 await page.getByRole('button',{name:'1.5.0',exact:true}).tap()
 await expect(page.getByRole('article',{name:'1.5.0 변경사항'})).toContainText('레트로 모드')
 await page.setViewportSize({width:320,height:568})
 for(const theme of ['light','dark','retro']) {
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect(await page.locator('.patch-notes-content').evaluate(element=>element.scrollHeight>element.clientHeight)).toBe(true)
 }
 await page.getByRole('button',{name:'뒤로가기',exact:true}).tap()
 await expect(page.getByRole('region',{name:'앱 버전'})).toBeVisible()
 await expect(page.getByRole('button',{name:'MY',exact:true})).toHaveAttribute('aria-current','page')
 expect(errors).toEqual([])
})
