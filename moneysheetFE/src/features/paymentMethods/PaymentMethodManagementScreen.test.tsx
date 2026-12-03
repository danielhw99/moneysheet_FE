import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/httpClient'
import PaymentMethodManagementScreen from './PaymentMethodManagementScreen'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', '') }
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open') }
})

it('lists payment methods, creates and renames, and preserves input on errors', async () => {
  const api = createMockDataAccess()
  render(
    <DataProvider implementation={api}>
      <PaymentMethodManagementScreen go={vi.fn()} />
    </DataProvider>,
  )

  expect(await screen.findByText('신용카드')).toBeInTheDocument()
  expect(screen.getByText('체크카드')).toBeInTheDocument()
  expect(screen.getByText('현금')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '현금 삭제' })).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: '지출 결제수단 추가' }))
  const addInput = screen.getByLabelText('새 결제수단 이름')
  await userEvent.type(addInput, '교통카드')
  await userEvent.click(screen.getByRole('button', { name: '추가' }))
  expect(await screen.findByText('교통카드')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: '교통카드 수정' }))
  const editInput = screen.getByLabelText('결제수단 이름 수정')
  fireEvent.change(editInput, { target: { value: '현금' } })
  await userEvent.click(screen.getByRole('button', { name: '저장' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('이미 사용 중인 이름입니다.')
  expect(editInput).toHaveValue('현금')

  vi.spyOn(api, 'updatePaymentMethod').mockRejectedValueOnce(
    new ApiError(400, 'VALIDATION', 'validation', [{ field: 'name', message: '이름을 확인해 주세요.' }]),
  )
  fireEvent.change(editInput, { target: { value: '모바일카드' } })
  await userEvent.click(screen.getByRole('button', { name: '저장' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('이름을 확인해 주세요.')
  expect(editInput).toHaveValue('모바일카드')

  await userEvent.click(screen.getByRole('button', { name: '저장' }))
  await waitFor(() => expect(screen.getByText('모바일카드')).toBeInTheDocument())
})


it('confirms deletion and preserves editing input on failure, clearing it on success', async () => {
  const api = createMockDataAccess()
  const remove = vi.spyOn(api, 'deletePaymentMethod').mockRejectedValueOnce(new Error('삭제 실패'))
  render(<DataProvider implementation={api}><PaymentMethodManagementScreen go={vi.fn()} /></DataProvider>)
  await userEvent.click(await screen.findByRole('button', { name: '현금 수정' }))
  const input = screen.getByLabelText('결제수단 이름 수정')
  fireEvent.change(input, { target: { value: '작성 중 이름' } })
  await userEvent.click(screen.getByRole('button', { name: '현금 삭제' }))
  let dialog = screen.getByRole('dialog', { name: '지출 결제수단 삭제' })
  expect(dialog).toHaveTextContent('미지정')
  expect(dialog).toHaveTextContent('기록과 금액은 유지됩니다')
  await userEvent.click(within(dialog).getByRole('button', { name: '취소' }))
  expect(remove).not.toHaveBeenCalled()
  expect(input).toHaveValue('작성 중 이름')
  await userEvent.click(screen.getByRole('button', { name: '현금 삭제' }))
  dialog = screen.getByRole('dialog')
  await userEvent.click(within(dialog).getByRole('button', { name: '삭제' }))
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('삭제 실패')
  expect(input).toHaveValue('작성 중 이름')
  await userEvent.click(within(dialog).getByRole('button', { name: '삭제' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.queryByLabelText('결제수단 이름 수정')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '현금 삭제' })).not.toBeInTheDocument()
  expect(screen.getByRole('region', { name: '결제수단 관리 영역' })).toHaveFocus()
})

it('refreshes a delete 404 and preserves an unrelated add draft', async () => {
  const api = createMockDataAccess()
  const original = api.deletePaymentMethod.bind(api)
  vi.spyOn(api, 'deletePaymentMethod').mockImplementationOnce(async id => {
    await original(id)
    throw new ApiError(404, 'NOT_FOUND', '이미 삭제된 결제수단입니다.')
  })
  render(<DataProvider implementation={api}><PaymentMethodManagementScreen go={vi.fn()} /></DataProvider>)
  await userEvent.click(await screen.findByRole('button', { name: '지출 결제수단 추가' }))
  await userEvent.type(screen.getByLabelText('새 결제수단 이름'), '작성 중')
  await userEvent.click(screen.getByRole('button', { name: '현금 삭제' }))
  const dialog = screen.getByRole('dialog')
  await userEvent.click(within(dialog).getByRole('button', { name: '삭제' }))
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('이미 삭제된')
  await waitFor(() => expect(screen.queryByRole('button', { name: '현금 삭제' })).not.toBeInTheDocument())
  await userEvent.click(within(dialog).getByRole('button', { name: '취소' }))
  expect(screen.getByLabelText('새 결제수단 이름')).toHaveValue('작성 중')
})

it('switches to the independent income list and creates an income method', async () => {
  const api=createMockDataAccess()
  render(<DataProvider implementation={api}><PaymentMethodManagementScreen go={vi.fn()} /></DataProvider>)
  await screen.findByText('신용카드')
  await userEvent.click(screen.getByRole('button',{name:'입금 방법'}))
  await screen.findByText('계좌이체')
  expect(screen.queryByText('신용카드')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button',{name:'입금 방법 추가'}))
  await userEvent.type(screen.getByLabelText('새 입금 방법 이름'),'급여계좌')
  await userEvent.click(screen.getByRole('button',{name:'추가'}))
  await screen.findByText('급여계좌')
  expect((await api.getPaymentMethods('income')).some(row=>row.name==='급여계좌')).toBe(true)
  expect((await api.getPaymentMethods('expense')).some(row=>row.name==='급여계좌')).toBe(false)
})

it('disables other edit buttons while an add or edit form is open', async () => {
 const api=createMockDataAccess()
 render(<DataProvider implementation={api}><PaymentMethodManagementScreen go={vi.fn()}/></DataProvider>)
 await screen.findByText('신용카드')
 await userEvent.click(screen.getByRole('button',{name:'지출 결제수단 추가'}))
 await userEvent.type(screen.getByLabelText('새 결제수단 이름'),'추가 초안')
 expect(screen.getByRole('button',{name:'현금 수정'})).toBeDisabled()
 await userEvent.click(screen.getByRole('button',{name:'취소'}))
 await userEvent.click(screen.getByRole('button',{name:'신용카드 수정'}))
 await userEvent.type(screen.getByLabelText('결제수단 이름 수정'),' 편집')
 expect(screen.getByRole('button',{name:'현금 수정'})).toBeDisabled()
 expect(screen.getByLabelText('결제수단 이름 수정')).toHaveValue('신용카드 편집')
})
