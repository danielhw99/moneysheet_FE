import { selectChoice } from '../../test/selectChoice'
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
  livingBudgetStartDate: '2026-11-01',
  items,
  livingBudget: { paymentMode: 'threeInstallments', weekday: 10000, saturday: 10000, sunday: 10000 },
  fixedTotal: items.reduce((sum, item) => sum + item.amount, 0),
  livingBudgetSummary: { total: 300000, installments: [100000, 100000, 100000] },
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
  fireEvent.click(select)
  const labels = within(screen.getByRole('listbox')).getAllByRole('option').map(option => option.querySelector('span')?.textContent)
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
  fireEvent.click(select)
  const labels = within(screen.getByRole('listbox')).getAllByRole('option').map(option => option.querySelector('span')?.textContent)
  expect(labels).toEqual(['항목 선택', '월세', '통신비'])
  expect(select).toHaveTextContent('월세')
})

it('shows a notice when every fixed-budget item is already completed for a new payment', () => {
  const budget = sampleBudget([
    { id: '1', name: '월세', categoryId: null, amount: 500000, paid: 500000, remaining: 0, complete: true },
  ])

  renderFixedForm(budget)

  const select = screen.getByRole('combobox', { name: '고정지출 예산 항목' })
  fireEvent.click(select);expect(screen.getAllByRole('option')).toHaveLength(1)
  expect(screen.getByText('이번 달 고정지출 항목이 모두 지급 완료되었어요.')).toBeInTheDocument()
})

it('fills the remaining budget without saving until submitted', async () => {
  const budget = sampleBudget([
    { id: '2', name: '통신비', categoryId: null, amount: 50000, paid: 20000, remaining: 30000, complete: false },
  ])
  const { onSave } = renderFixedForm(budget)
  const fill = screen.getByRole('button', { name: '잔액 모두 입력' })
  expect(fill).toBeDisabled()
  selectChoice(screen.getByRole('combobox', { name: '고정지출 예산 항목' }), '2')
  const paymentSelect = screen.getByRole('combobox', { name: '결제수단' })
  await waitFor(() => expect(paymentSelect).toBeEnabled())
  selectChoice(paymentSelect, '1')
  fireEvent.click(fill)
  expect(screen.getByRole('textbox', { name: '이번 지급액' })).toHaveValue('30,000')
  expect(onSave).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ amount: 30000, budgetItemId: '2', paymentMethodId: '1' }), expect.any(Object)))
})

const existingPayment: MoneyRecord = {
  id: '90', date: '2026-11-10', time: '12:00', title: '월세', amount: 20000,
  direction: 'expense', categoryId: null, budgetItemId: '1', paymentMethodId: '1', completedOn: null,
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
  selectChoice(screen.getByRole('combobox', { name: '고정지출 예산 항목' }), '2')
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
  selectChoice(screen.getByRole('combobox', { name: '고정지출 예산 항목' }), '2')
  expect(screen.getByRole('button', { name: '잔액 모두 입력' })).toBeDisabled()
})

it('requires payment method on transactions and fixed-pay including legacy null edits, keeps memos optional, and omits it on cash flows', async () => {
  const onSave = vi.fn().mockResolvedValue(undefined)
  const legacyTx: MoneyRecord = {
    id: '10', date: '2026-11-10', time: '12:00', title: '점심', amount: 11000,
    direction: 'expense', categoryId: null, paymentMethodId: null, completedOn: null,
  }
  const view = render(
    <DataProvider implementation={createMockDataAccess()}>
      <RecordForm kind="transactions" item={legacyTx} initialDate="2026-11-10" budget={null} refreshing={false} onSave={onSave} onDelete={vi.fn()} onCancel={vi.fn()} />
    </DataProvider>,
  )
  const pmSelect = screen.getByRole('combobox', { name: '결제수단' })
  await waitFor(() => expect(pmSelect).toBeEnabled())
  expect(pmSelect).toHaveTextContent('미지정 (결제수단 선택)')
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('결제수단을 선택해 주세요.')
  expect(onSave).not.toHaveBeenCalled()
  selectChoice(pmSelect, '2')
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ paymentMethodId: '2' })))

  onSave.mockClear()
  view.rerender(
    <DataProvider implementation={createMockDataAccess()}>
      <RecordForm key="memos" kind="memos" initialDate="2026-11-10" budget={null} refreshing={false} onSave={onSave} onDelete={vi.fn()} onCancel={vi.fn()} />
    </DataProvider>,
  )
  expect(screen.getByRole('combobox', { name: '결제수단 (선택)' })).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('임시 출금 금액'), { target: { value: '5000' } })
  fireEvent.change(screen.getByLabelText('내용'), { target: { value: '메모' } })
  fireEvent.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ paymentMethodId: null }), expect.any(Object)))

  view.rerender(
    <DataProvider implementation={createMockDataAccess()}>
      <RecordForm key="income" kind="income" initialDate="2026-11-10" budget={null} refreshing={false} onSave={onSave} onDelete={vi.fn()} onCancel={vi.fn()} />
    </DataProvider>,
  )
  expect(screen.queryByRole('combobox', { name: /결제수단/ })).not.toBeInTheDocument()
})

it.each([['income','입금 방법','5'],['extra','결제수단','1']] as const)('requires the correct method when writing Monthly %s', async (kind,label,selected) => {
  const onSave=vi.fn().mockResolvedValue(undefined)
  render(<DataProvider implementation={createMockDataAccess()}><RecordForm kind={kind} initialDate="2026-11-10" budget={null} refreshing={false} onSave={onSave} onDelete={vi.fn()} onCancel={vi.fn()} /></DataProvider>)
  const field=await screen.findByRole('combobox',{name:label})
  await waitFor(()=>expect(field).toBeEnabled())
  fireEvent.click(field)
  expect(within(screen.getByRole('listbox')).queryByRole('option',{name:kind==='income'?'신용카드':'계좌이체'})).not.toBeInTheDocument()
  fireEvent.keyDown(screen.getByRole('listbox'),{key:'Escape'})
  fireEvent.change(screen.getByLabelText(kind==='income'?'금액':'금액'),{target:{value:'100'}})
  fireEvent.change(screen.getByLabelText('내용'),{target:{value:'Monthly'}})
  fireEvent.click(screen.getByRole('button',{name:'저장'}))
  expect(onSave).not.toHaveBeenCalled()
  selectChoice(field, selected)
  fireEvent.click(screen.getByRole('button',{name:'저장'}))
  await waitFor(()=>expect(onSave).toHaveBeenCalledWith(expect.objectContaining({paymentMethodId:selected,direction:kind==='income'?'income':'expense'}),expect.any(Object)))
})

it('saves an explicit click during IME composition while composition Enter does not submit',async()=>{
 const save=vi.fn().mockResolvedValue(undefined)
 render(<DataProvider implementation={createMockDataAccess()}><RecordForm kind="memos" initialDate="2026-11-10" budget={null} refreshing={false} onSave={save} onDelete={vi.fn()} onCancel={vi.fn()}/></DataProvider>);
 fireEvent.change(screen.getByLabelText('임시 출금 금액'),{target:{value:'5000'}});const content=screen.getByLabelText('내용');fireEvent.compositionStart(content);fireEvent.change(content,{target:{value:'친구 정산'}});
 fireEvent.keyDown(content,{key:'Enter',isComposing:true,keyCode:229});expect(save).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'저장'}));await waitFor(()=>expect(save).toHaveBeenCalledOnce());expect(save.mock.calls[0][0]).toBeDefined()
})
