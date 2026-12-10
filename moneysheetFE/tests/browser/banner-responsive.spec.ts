import { expect, test } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

for(const placement of ['home','daily'] as const)test(`${placement} keeps real copy readable and artwork inside the slot across themes and font sizes`,async({page})=>{
 const title='배너를 관리자 모드로 진행합니다!',description='그림과 문구를 따로 관리하세요.'
 const artwork=fs.readFileSync(path.join(process.cwd(),'public/promotions/retro-v1.webp'))
 await page.route('**/api/v1/banners?*',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({items:[{id:'1',title,description,imageAlt:'컴퓨터 그림',kind:'announcement',imageUrl:'/api/v1/banners/1/image',imageVersion:'a'.repeat(64),target:{type:'screen',screen:'displaySettings'}}],nextChangeAt:null})}))
 await page.route('**/api/v1/banners/1/image?*',route=>route.fulfill({contentType:'image/webp',body:artwork}))
 await page.setViewportSize({width:320,height:640})
 await page.goto(`/tests/browser/banner-public.html?placement=${placement}&width=80`)
 const banner=page.getByRole('region',{name:'머니시트 소식'})
 await expect(banner).toBeVisible();await expect(banner.locator('.remote-banner-copy strong')).toHaveText(title)
 for(const theme of ['light','dark','retro'])for(const adjustment of [-2,3]){
  await page.evaluate(({theme,adjustment})=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment',adjustment+'px')},{theme,adjustment})
  const layout=await banner.evaluate(element=>{
   const slot=element.getBoundingClientRect(),copy=element.querySelector('.remote-banner-copy')!.getBoundingClientRect(),picture=element.querySelector('.remote-banner-media')!.getBoundingClientRect(),heading=element.querySelector('strong')!.getBoundingClientRect(),close=element.querySelector('.promo-close')!.getBoundingClientRect()
   return {slot:{x:slot.x,y:slot.y,right:slot.right,bottom:slot.bottom},copy:{x:copy.x,y:copy.y,right:copy.right,bottom:copy.bottom},picture:{x:picture.x,y:picture.y,right:picture.right,bottom:picture.bottom},headingBottom:heading.bottom,closeBottom:close.bottom,font:parseFloat(getComputedStyle(element.querySelector('strong')!).fontSize),textColor:getComputedStyle(element.querySelector('strong')!).color,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1}
  })
  expect(layout.horizontalOverflow).toBe(false)
  expect(layout.copy.x).toBeGreaterThanOrEqual(layout.slot.x)
  expect(layout.copy.right).toBeLessThanOrEqual(layout.slot.right+1)
  expect(layout.copy.bottom).toBeLessThanOrEqual(layout.slot.bottom-8)
  expect(layout.picture.right).toBeLessThanOrEqual(layout.slot.right)
  expect(layout.font).toBe(placement==='home'?13+adjustment:11+adjustment)
  expect(layout.textColor).toBe('rgb(0, 0, 0)')
  if(placement==='home')expect(layout.copy.right).toBeLessThanOrEqual(layout.picture.x)
  else {expect(layout.copy.y).toBeGreaterThanOrEqual(layout.picture.bottom);expect(layout.picture.y).toBeGreaterThanOrEqual(layout.closeBottom)}
 }
 await page.getByRole('button',{name:title,exact:true}).tap();await expect(page.getByRole('heading',{name:'화면 설정'})).toBeVisible()
})

test('custom colors survive all themes and announcement links are not labelled as advertising',async({page})=>{
 await page.route('**/api/v1/banners?*',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({items:[{id:'1',title:'링크 소식',description:'자세히 보기',imageAlt:'그림',kind:'announcement',backgroundColor:'#123456',imageUrl:'/api/v1/banners/1/image',imageVersion:'a'.repeat(64),target:{type:'external',url:'https://moneysheet.site/privacy/'}}],nextChangeAt:null})}))
 await page.route('**/api/v1/banners/1/image?*',route=>route.fulfill({contentType:'image/webp',body:fs.readFileSync(path.join(process.cwd(),'public/promotions/retro-v1.webp'))}))
 await page.goto('/tests/browser/banner-public.html')
 const banner=page.getByRole('region',{name:'머니시트 소식'}),link=page.getByRole('link',{name:'링크 소식',exact:true})
 await expect(link).toHaveAttribute('href','https://moneysheet.site/privacy/')
 await expect(link).toHaveAttribute('rel','noopener noreferrer')
 await expect(banner.getByText('광고',{exact:true})).toHaveCount(0)
 for(const theme of ['light','dark','retro']){
  await page.evaluate(value=>document.documentElement.dataset.theme=value,theme)
  await expect(banner).toHaveCSS('background-color','rgb(18, 52, 86)')
  await expect(banner.locator('.remote-banner-copy strong')).toHaveCSS('color','rgb(255, 255, 255)')
 }
})
