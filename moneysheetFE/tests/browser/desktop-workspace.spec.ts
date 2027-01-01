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

test('Daily keeps the filtered ledger visible while editing and saving in the side pane', async ({ page }) => {
  await page.clock.setFixedTime(new Date(today + 'T12:00:00+09:00'))
  await page.addInitScript(id => localStorage.setItem(`moneysheet:onboarding:v1:${id}`, 'done'), profile.id)
  const transactions = [
    { id: '1', date: today, time: '12:00', direction: 'expense', amount: 7800, title: '점심 식사', categoryId: null, paymentMethodId: '1' },
    { id: '2', date: today, time: '13:30', direction: 'income', amount: 9000, title: '정산', categoryId: null, paymentMethodId: '5' },
  ]
  await page.route('**/api/v{1,2}/**', async route => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/summaries/daily')) return route.fulfill({ json: { ...daily(today), transactions } })
    if (url.pathname.endsWith('/transactions/1')) return route.fulfill({ json: transactions[0] })
    if (url.pathname.endsWith('/transactions') && route.request().method() === 'POST') {
      const row = { ...route.request().postDataJSON(), id: '3' }
      transactions.push(row)
      return route.fulfill({ json: row })
    }
    return route.fulfill({ json: await financeResponse(url).json() })
  })
  await page.goto('/')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Daily').click()
  const rows = page.locator('.journal-item')
  await expect(rows.first()).toContainText('정산')
  await expect(page.locator('.journal-totals')).toContainText('+1,200원')
  const search = page.getByRole('textbox', { name: '내용 검색' })
  await search.fill('점심')
  await expect(rows).toHaveCount(1)
  await rows.first().click()
  const title = page.getByRole('textbox', { name: '내용', exact: true })
  await expect(title).toHaveValue('점심 식사')
  await button('취소').click()
  await expect(search).toHaveValue('점심')
  await search.clear()
  await button('지출').click()
  await expect(page.locator('.journal-totals')).toContainText('-7,800원')
  await button('내역 추가').click()
  await expect(rows.first()).toBeVisible()
  const amount = page.getByRole('textbox', { name: '지출 금액' })
  await expect(amount).toBeFocused()
  await amount.fill('3500')
  await title.fill('커피')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(title).toHaveValue('커피')
  await page.setViewportSize({ width: 1024, height: 720 })
  await page.getByRole('combobox', { name: '결제수단' }).click()
  await page.getByRole('option', { name: '체크카드' }).click()
  await button('저장').click()
  await expect(rows).toHaveCount(2)
  await expect(page.locator('.journal-totals')).toContainText('-11,300원')
  await expect(page.getByText('커피')).toBeVisible()
  await button('메모 추가').click()
  await expect(page.getByRole('group', { name: '메모 입출금 구분' })).toBeVisible()
  await button('취소').click()
  await button('지급 기록').click()
  await expect(page.getByRole('combobox', { name: '고정지출 예산 항목' })).toBeVisible()
  await expect(rows).toHaveCount(2)
})
