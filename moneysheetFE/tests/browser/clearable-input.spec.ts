import {test,expect} from '@playwright/test'
test('clear controls preserve focus, password actions and mobile layout in each theme',async({page})=>{
 await page.goto('/tests/browser/clearable-input.html')
 for(const theme of ['light','dark','retro']){
  await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-size-adjustment','3px')},theme)
  await page.getByRole('textbox',{name:'이메일',exact:true}).fill('preview@example.com')
  await page.getByLabel('비밀번호',{exact:true}).fill('preview password')
  await page.getByRole('textbox',{name:'월 예산',exact:true}).fill('123456')
  const clear=page.getByRole('button',{name:'비밀번호 지우기'}),eye=page.getByRole('button',{name:'비밀번호 표시'})
  const a=(await clear.boundingBox())!,b=(await eye.boundingBox())!
  expect(a.width).toBeGreaterThanOrEqual(44);expect(a.x+a.width).toBeLessThanOrEqual(b.x+1)
  expect(await clear.evaluate(element=>getComputedStyle(element).boxShadow)).toBe('none')
  await clear.tap();await expect(page.getByLabel('비밀번호',{exact:true})).toHaveValue('');await expect(page.getByLabel('비밀번호',{exact:true})).toBeFocused()
  await page.getByRole('button',{name:'금액 지우기'}).tap();await expect(page.getByRole('textbox',{name:'월 예산',exact:true})).toHaveValue('')
  await page.getByRole('textbox',{name:'월 예산',exact:true}).pressSequentially('5678');await expect(page.getByRole('textbox',{name:'월 예산',exact:true})).toHaveValue('5,678')
  await page.getByRole('button',{name:'입력 잠금',exact:true}).tap();await expect(page.getByRole('button',{name:'이메일 지우기'})).toBeHidden()
  await page.getByRole('button',{name:'입력 잠금 해제'}).tap();await expect(page.getByRole('button',{name:'이메일 지우기'})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
})
