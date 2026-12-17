import { expect, test } from '@playwright/test'
import { budget, financeResponse, month } from '../../src/test/financeFixtures'

test('first budget retries a failed save and opens the guide from Home after success', async ({ page }) => {
  let ready = false
  let writes = 0
  await page.route('**/api/v{1,2}/**', async route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (path.endsWith('/budget') && !ready) {
      return route.fulfill({ status: 409, json: { code: 'BUDGET_NOT_READY', message: '예산을 설정해 주세요.' } })
    }
    if (path.endsWith('/budget-preparation')) {
      return route.fulfill({ json: {
        month, status: 'draft', livingBudgetStartDateEditable: true, copiedFromMonth: null,
        items: [], livingBudgetStartDate: month + '-01',
        livingBudget: { paymentMode: 'threeInstallments', weekday: null, saturday: null, sunday: null },
      } })
    }
    if (path.endsWith('/budget-setup')) {
      writes += 1
      expect(request.method()).toBe('PUT')
      expect(request.headers()['x-csrf-token']).toBe('csrf')
      const input = request.postDataJSON()
      expect(input).toMatchObject({ items: [], livingBudgetStartDate: month + '-01', livingBudget: { paymentMode: 'monthStart' } })
      for (const key of ['weekday', 'saturday', 'sunday']) expect(input.livingBudget[key]).toBeGreaterThan(0)
      if (writes === 1) return route.fulfill({ status: 503, json: { code: 'SERVER', message: '저장 실패 예시' } })
      ready = true
      return route.fulfill({ json: { ...budget(), livingBudget: input.livingBudget } })
    }
    const response = financeResponse(request.url())
    return route.fulfill({ status: response.status, contentType: 'application/json', body: await response.text() })
  })

  await page.goto('/')
  await page.getByRole('button', { name: '빠른 시작', exact: true }).click()
  await page.getByRole('textbox').first().fill('300000')
  await page.getByRole('button', { name: '다음', exact: true }).click()
  await page.getByRole('button', { name: '다음', exact: true }).click()
  const transfer = page.getByRole('main', { name: '예산 이동 안내' })
  const save = transfer.getByRole('button', { name: '완료', exact: true })
  await save.click()
  await expect(transfer.getByRole('alert')).toHaveText('저장 실패 예시')
  const completion = page.getByRole('heading', { name: '완료', exact: true })
  await expect(completion).toHaveCount(0)
  await expect(save).toBeEnabled()
  await save.click()
  await expect(completion).toBeVisible()
  await expect(page.getByText('모든 준비를 마쳤습니다.')).toBeVisible()
  await expect(page.getByText('사용 가이드를 확인해주세요.')).toBeVisible()
  await expect(page.getByRole('heading', { name: '머니시트 계좌 사용 방법' })).toHaveCount(0)
  await page.getByRole('button', { name: '사용 가이드 보기' }).click()
  const tutorial = page.getByRole('dialog')
  await expect(page.getByRole('heading', { name: '머니시트 계좌 사용 방법', exact: true })).toBeVisible()
  for (let index = 0; index < 14; index++) await tutorial.getByRole('button', { name: '다음', exact: true }).click()
  await tutorial.getByRole('button', { name: '시작하기', exact: true }).click()
  await expect(page.getByRole('button', { name: '홈', exact: true })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: '앱 설정', exact: true }).click()
  await page.getByRole('button', { name: '사용 가이드', exact: true }).click()
  const guide = page.getByRole('dialog', { name: '사용 가이드' })
  await guide.getByRole('button', { name: '이번 달 현황을 확인해요' }).click()
  await expect(page.getByRole('region', { name: '이번 달 현황 사용 방법' })).toBeVisible()
  await page.getByRole('button', { name: '‹ 목록', exact: true }).click()
  await page.getByRole('button', { name: '닫기', exact: true }).click()
  await expect(page.getByRole('button', { name: '홈', exact: true })).toHaveAttribute('aria-current', 'page')
  expect(writes).toBe(2)
})
