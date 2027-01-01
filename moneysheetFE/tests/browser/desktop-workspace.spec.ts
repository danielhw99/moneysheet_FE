import { test, expect } from '@playwright/test'
import { daily, financeResponse, home, month, profile, today } from '../../src/test/financeFixtures'

test.use({ viewport: { width: 1366, height: 768 }, isMobile: false, hasTouch: false, timezoneId: 'Asia/Seoul' })

test('calendar selection, edit guards and date context survive desktop layout changes', async ({ page }) => {
  // The remote browser and the fixture process may be on different calendar dates.
  await page.clock.setFixedTime(new Date(today + 'T12:00:00+09:00'))
  const date = month + (today.endsWith('-01') ? '-02' : '-01')
  const requests: string[] = []
  await page.addInitScript(id => localStorage.setItem(`moneysheet:onboarding:v1:${id}`, 'done'), profile.id)
  await page.route('**/api/v{1,2}/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/summaries/home')) {
      const summary = home()
      const days = summary.days.map(day => day.date === date
        ? { ...day, entries: [{ label: '내역 지출', kind: 'transaction', amount: -7800 }] }
        : day)
      return route.fulfill({ json: { ...summary, days } })
    }
    if (url.pathname.endsWith('/summaries/daily')) {
      const selected = url.searchParams.get('date')!
      requests.push(selected)
      const transactions = selected === date
        ? [{ id: '1', date, time: '12:00', direction: 'expense', amount: 7800, title: '점심 식사', categoryId: null, paymentMethodId: '1' }]
        : []
      return route.fulfill({ json: { ...daily(selected), transactions } })
    }
    const response = financeResponse(url)
    return route.fulfill({ json: await response.json() })
  })
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: '주 메뉴' })
  const panel = page.getByRole('complementary', { name: '선택한 날짜' })
  const cell = page.locator(`.day-cell[aria-label^="${date}"]`)
  await expect(navigation.getByRole('button', { name: '달력' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.bottom-nav')).toHaveCount(0)
  await expect(cell).toContainText('-7,800')
  await cell.click()
  await expect(panel).toContainText('점심 식사')
  await page.getByRole('group', { name: '달력 표시 항목' }).getByRole('button', { name: '내역' }).click()
  await expect(cell).not.toContainText('-7,800')
  await expect(panel).toContainText('점심 식사')
  await page.getByRole('button', { name: '빠른 작성' }).click()
  await page.getByRole('button', { name: '내역 작성' }).click()
  await expect(page.locator('input[type="date"]')).toHaveValue(date)
  const title = page.getByRole('textbox', { name: '내용', exact: true })
  await title.fill('작성 중')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expect(title).toHaveValue('작성 중')
  await page.setViewportSize({ width: 1024, height: 720 })
  await navigation.getByRole('button', { name: 'Monthly' }).click()
  await page.getByRole('button', { name: '계속 작성' }).click()
  await expect(title).toHaveValue('작성 중')
  await title.clear()
  await page.getByRole('button', { name: '취소', exact: true }).click()
  await expect(cell).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toContainText('점심 식사')
  await page.getByRole('button', { name: '오늘', exact: true }).click()
  await expect(panel.getByText('점심 식사')).toHaveCount(0)
  await expect(panel.locator('time')).toHaveAttribute('datetime', today)
  await expect(panel.locator('.day-balance')).toBeVisible()
  await expect(panel.locator('.day-balance svg')).toHaveCount(0)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(panel).toHaveCount(0)
  const count = requests.length
  await cell.click()
  await expect(cell).toHaveAttribute('aria-pressed', 'true')
  expect(requests).toHaveLength(count)
})
