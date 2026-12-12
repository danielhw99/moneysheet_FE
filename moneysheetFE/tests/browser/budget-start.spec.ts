import { test, expect } from '@playwright/test'

for (const theme of ['light', 'dark', 'retro']) {
 test(`budget start choices in ${theme} with large text`, async ({ page }) => {
  await page.addInitScript(value => {
   localStorage.setItem('moneysheet.theme', value)
   localStorage.setItem('moneysheet.fontSizeStep', '3')
  }, theme)
  await page.goto('/tests/browser/budget-start.html')
  const start = page.getByRole('main', { name: '시작하기' })
  await expect(start.getByRole('button')).toHaveCount(2)
  await expect(start.getByRole('button', { name: '빠른 시작' })).toBeDisabled()
  await expect(start.getByRole('button', { name: '예산 상세 설정' })).toBeInViewport()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  const dimensions = await start.evaluate(element => ({ width: element.scrollWidth, client: element.clientWidth }))
  expect(dimensions.width).toBe(dimensions.client)
  await page.screenshot({ path: `test-results/budget-start-${theme}.png` })
  await start.getByRole('button', { name: '예산 상세 설정' }).click()
  await expect(page.getByRole('heading', { name: '고정비 설정' })).toBeFocused()
 })
}
