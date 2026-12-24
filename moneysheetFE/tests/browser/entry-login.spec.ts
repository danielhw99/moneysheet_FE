import {test,expect} from '@playwright/test'
import {financeResponse,profile} from '../../src/test/financeFixtures'

test('app entry renews once, focus and ordinary reads do not, and reentry renews again',async({page})=>{
 let entries=0,plain=0
 await page.addInitScript(()=>{localStorage.setItem('moneysheet:onboarding:v1:1','done');localStorage.setItem('moneysheet:onboarding:v1:1:welcome','seen')})
 await page.route('**/api/v{1,2}/**',async route=>{
  const url=new URL(route.request().url())
  if(url.pathname==='/api/v1/auth/session'){
   if(url.searchParams.get('entry')==='true')entries++;else plain++
   expect(route.request().method()).toBe('POST')
   expect(route.request().headers()['x-csrf-token']).toBe('csrf')
   return route.fulfill({json:profile})
  }
  const response=financeResponse(url);return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()})
 })
 await page.goto('/');await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible();expect(entries).toBe(1)
 await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('online'))})
 await page.getByRole('button',{name:'MY',exact:true}).tap();await expect(page.getByRole('button',{name:'계정관리',exact:true})).toBeVisible()
 expect(entries).toBe(1);expect(plain).toBe(0)
 await page.evaluate(()=>{
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'))
  Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'))
 })
 await expect.poll(()=>entries).toBe(2)
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await page.getByRole('button',{name:'Daily',exact:true}).tap()
 await expect(page.getByRole('button',{name:'Daily',exact:true})).toBeVisible()
 expect(entries).toBe(2)
 await page.reload();await expect(page.getByRole('navigation',{name:'하단 메뉴'})).toBeVisible();expect(entries).toBe(3)
})
