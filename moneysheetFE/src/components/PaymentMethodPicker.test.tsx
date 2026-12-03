import { useState } from 'react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { mockDialog } from '../test/mockDialog'
import PaymentMethodPicker from './PaymentMethodPicker'
import { DataProvider } from '../data/DataProvider'
import { createMockDataAccess } from '../data/mock/createMockDataAccess'

mockDialog()

it('loads shared payment methods, supports inline creation, and selects the new item immediately', async () => {
  const api = createMockDataAccess()
  const onChange = vi.fn()
  render(
    <DataProvider implementation={api}>
      <PaymentMethodPicker value={null} onChange={onChange} />
    </DataProvider>,
  )

  const select = screen.getByRole('combobox', { name: '결제수단' })
  await waitFor(() => expect(select).toBeEnabled())
  const options = within(select).getAllByRole('option').map(o => o.textContent)
  expect(options).toEqual(['결제수단 선택', '신용카드', '체크카드', '현금', '＋ 결제수단 추가'])

  await userEvent.selectOptions(select, '__add__')
  const nameInput = screen.getByLabelText('새 결제수단 이름')
  await userEvent.type(nameInput, '교통카드')
  await userEvent.click(screen.getByRole('button', { name: '추가' }))

  await waitFor(() => expect(onChange).toHaveBeenCalledWith(expect.any(String)))
  expect(screen.queryByLabelText('새 결제수단 이름')).not.toBeInTheDocument()
  expect(within(select).getByRole('option', { name: '교통카드' })).toBeInTheDocument()
})

it('preserves typed name when inline creation fails and supports optional clearing', async () => {
  const api = createMockDataAccess()
  vi.spyOn(api, 'createPaymentMethod').mockRejectedValueOnce(new Error('저장 실패'))
  const onChange = vi.fn()
  function Parent() {
    const [value,setValue]=useState<string | null>('1')
    return <PaymentMethodPicker value={value} onChange={next => { onChange(next); setValue(next) }} optional />
  }
  render(<DataProvider implementation={api}><Parent /></DataProvider>)

  const select = screen.getByRole('combobox', { name: '결제수단 (선택)' })
  await waitFor(() => expect(select).toBeEnabled())

  await userEvent.selectOptions(select, '__add__')
  const input = screen.getByLabelText('새 결제수단 이름')
  fireEvent.change(input, { target: { value: '법인카드' } })
  await userEvent.click(screen.getByRole('button', { name: '추가' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('저장 실패')
  expect(input).toHaveValue('법인카드')

  await userEvent.click(screen.getByRole('button', { name: '추가 취소' }))
  await userEvent.selectOptions(select, '')
  expect(onChange).toHaveBeenCalledWith(null)
  expect(select).toHaveValue('')
})

it('does not carry an inline-created expense method into the income choices', async () => {
 const api=createMockDataAccess()
 vi.spyOn(api,'createPaymentMethod').mockResolvedValue({id:'99',name:'지출 전용',direction:'expense'})
 const picker=(direction:'expense'|'income')=><DataProvider implementation={api}><PaymentMethodPicker value={null} onChange={vi.fn()} direction={direction}/></DataProvider>
 const view=render(picker('expense'))
 const expense=screen.getByRole('combobox',{name:'결제수단'})
 await waitFor(()=>expect(expense).toBeEnabled())
 await userEvent.selectOptions(expense,'__add__')
 await userEvent.type(screen.getByLabelText('새 결제수단 이름'),'지출 전용')
 await userEvent.click(screen.getByRole('button',{name:'추가'}))
 expect(await screen.findByRole('option',{name:'지출 전용'})).toBeInTheDocument()
 view.rerender(picker('income'))
 const income=screen.getByRole('combobox',{name:'입금 방법'})
 await waitFor(()=>expect(income).toBeEnabled())
 expect(within(income).queryByRole('option',{name:'지출 전용'})).not.toBeInTheDocument()
 expect(within(income).getByRole('option',{name:'계좌이체'})).toBeInTheDocument()
})
