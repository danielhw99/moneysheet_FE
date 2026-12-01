import { mockDialog } from '../../test/mockDialog'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

function renderFixedForm(budget: BudgetSummary, item?: Readonly<MoneyRecord>, refreshing = false) {
  const onSave = vi.fn().mockResolvedValue(undefined)
  const view = render(
    <DataProvider implementation={createMockDataAccess()}>
      <RecordForm
        kind="fixed-pay"
        item={item}
        initialDate="2026-11-10"
        budget={budget}
        refreshing={refreshing}
        onSave={onSave}
        onDelete={vi.fn()}
        onCancel={vi.fn()}
      />
    </DataProvider>,
  )
  return { ...view, onSave }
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

it('fills the remaining budget without saving until submitted', async () => {
  const budget = sampleBudget([
    { id: '2', name: '통신비', categoryId: null, amount: 50000, paid: 20000, remaining: 30000, complete: false },
  ])
  const { onSave } = renderFixedForm(budget)
  const fill = screen.getByRole('button', { name: '잔액 모두 입력' })
  expect(fill).toBeDisabled()
  fireEvent.change(screen.getByRole('combobox', { name: '고정지출 예산 항목' }), { target: { value: '2' } })
  fireEvent.click(fill)
  expect(screen.getByRole('textbox', { name: '이번 지급액' })).toHaveValue('30,000')
  expect(onSave).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ amount: 30000, budgetItemId: '2' }), expect.any(Object)))
})

const existingPayment: MoneyRecord = {
  id: '90', date: '2026-11-10', time: '12:00', title: '월세', amount: 20000,
  direction: 'expense', categoryId: null, budgetItemId: '1', completedOn: null,
}

it('includes the edited payment in available amount and still rejects overpayment', async () => {
  const budget = sampleBudget([
    { id: '1', name: '월세', categoryId: null, amount: 50000, paid: 50000, remaining: 0, complete: true },
  ])
  const { onSave } = renderFixedForm(budget, existingPayment)
  fireEvent.click(screen.getByRole('button', { name: '잔액 모두 입력' }))
  expect(screen.getByRole('textbox', { name: '이번 지급액' })).toHaveValue('20,000')
  fireEvent.change(screen.getByRole('textbox', { name: '이번 지급액' }), { target: { value: '20001' } })
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('지급 가능한 금액은 20,000원')
  expect(onSave).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '잔액 모두 입력' }))
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ amount: 20000, budgetItemId: '1' })))
})

it('does not add the edited payment to a different selected budget', () => {
  const budget = sampleBudget([
    { id: '1', name: '월세', categoryId: null, amount: 50000, paid: 20000, remaining: 30000, complete: false },
    { id: '2', name: '통신비', categoryId: null, amount: 50000, paid: 40000, remaining: 10000, complete: false },
  ])
  renderFixedForm(budget, existingPayment)
  fireEvent.click(screen.getByRole('button', { name: '잔액 모두 입력' }))
  expect(screen.getByRole('textbox', { name: '이번 지급액' })).toHaveValue('50,000')
  fireEvent.change(screen.getByRole('combobox', { name: '고정지출 예산 항목' }), { target: { value: '2' } })
  fireEvent.click(screen.getByRole('button', { name: '잔액 모두 입력' }))
  expect(screen.getByRole('textbox', { name: '이번 지급액' })).toHaveValue('10,000')
})

it('disables filling while refreshing or when the selected item has no available amount', () => {
  const budget = sampleBudget([
    { id: '1', name: '월세', categoryId: null, amount: 50000, paid: 20000, remaining: 30000, complete: false },
    { id: '2', name: '통신비', categoryId: null, amount: 50000, paid: 50000, remaining: 0, complete: true },
  ])
  const view = renderFixedForm(budget, existingPayment, true)
  expect(screen.getByRole('button', { name: '잔액 모두 입력' })).toBeDisabled()
  view.unmount()
  renderFixedForm(budget, existingPayment)
  fireEvent.change(screen.getByRole('combobox', { name: '고정지출 예산 항목' }), { target: { value: '2' } })
  expect(screen.getByRole('button', { name: '잔액 모두 입력' })).toBeDisabled()
})
