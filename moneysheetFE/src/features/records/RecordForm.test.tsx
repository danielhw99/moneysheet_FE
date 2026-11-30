import { mockDialog } from '../../test/mockDialog'
import { render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import RecordForm from './RecordForm'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import type { BudgetSummary } from '../../data/MoneySheetDataAccess'
import type { MoneyRecord } from '../../data/models'

mockDialog()

const sampleBudget = (items: BudgetSummary['items']): BudgetSummary => ({
  month: '2026-11',
  foodStartDate: '2026-11-01',
  items,
  food: { paymentMode: 'threeInstallments', weekday: 10000, saturday: 10000, sunday: 10000 },
  fixedTotal: items.reduce((sum, item) => sum + item.amount, 0),
  foodSummary: { total: 300000, installments: [100000, 100000, 100000] },
})

function renderFixedForm(budget: BudgetSummary, item?: Readonly<MoneyRecord>) {
  return render(
    <DataProvider implementation={createMockDataAccess()}>
      <RecordForm
        kind="fixed-pay"
        item={item}
        initialDate="2026-11-10"
        budget={budget}
        refreshing={false}
        onSave={vi.fn()}
        onDelete={vi.fn()}
        onCancel={vi.fn()}
      />
    </DataProvider>,
  )
}

it('excludes completed fixed-budget items when creating a new fixed payment', () => {
  const budget = sampleBudget([
    { id: '1', name: '월세', categoryId: null, amount: 500000, paid: 500000, remaining: 0, complete: true },
    { id: '2', name: '통신비', categoryId: null, amount: 50000, paid: 20000, remaining: 30000, complete: false },
  ])

  renderFixedForm(budget)

  const select = screen.getByRole('combobox', { name: '고정지출 예산 항목' })
  const labels = within(select).getAllByRole('option').map(option => option.textContent)
  expect(labels).toEqual(['항목 선택', '통신비'])
})

it('keeps completed fixed-budget items in the selector when editing an existing payment', () => {
  const budget = sampleBudget([
    { id: '1', name: '월세', categoryId: null, amount: 500000, paid: 500000, remaining: 0, complete: true },
    { id: '2', name: '통신비', categoryId: null, amount: 50000, paid: 20000, remaining: 30000, complete: false },
  ])
  const existing: MoneyRecord = {
    id: '90',
    date: '2026-11-10',
    time: '12:00',
    title: '월세',
    amount: 500000,
    direction: 'expense',
    categoryId: null,
    budgetItemId: '1',
    completedOn: null,
  }

  renderFixedForm(budget, existing)

  const select = screen.getByRole('combobox', { name: '고정지출 예산 항목' }) as HTMLSelectElement
  const labels = within(select).getAllByRole('option').map(option => option.textContent)
  expect(labels).toEqual(['항목 선택', '월세', '통신비'])
  expect(select.value).toBe('1')
})

it('shows a notice when every fixed-budget item is already completed for a new payment', () => {
  const budget = sampleBudget([
    { id: '1', name: '월세', categoryId: null, amount: 500000, paid: 500000, remaining: 0, complete: true },
  ])

  renderFixedForm(budget)

  const select = screen.getByRole('combobox', { name: '고정지출 예산 항목' })
  expect(within(select).getAllByRole('option')).toHaveLength(1)
  expect(screen.getByText('이번 달 고정지출 항목이 모두 지급 완료되었어요.')).toBeInTheDocument()
})
