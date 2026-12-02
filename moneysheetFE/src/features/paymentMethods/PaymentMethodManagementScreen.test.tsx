import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ApiError } from '../../api/httpClient'
import PaymentMethodManagementScreen from './PaymentMethodManagementScreen'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'

it('lists payment methods, creates and renames without exposing delete, and preserves input on errors', async () => {
  const api = createMockDataAccess()
  render(
    <DataProvider implementation={api}>
      <PaymentMethodManagementScreen go={vi.fn()} />
    </DataProvider>,
  )

  expect(await screen.findByText('신용카드')).toBeInTheDocument()
  expect(screen.getByText('체크카드')).toBeInTheDocument()
  expect(screen.getByText('현금')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /삭제/ })).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: '결제수단 추가' }))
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
