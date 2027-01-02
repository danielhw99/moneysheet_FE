import { act, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import { currentMonth } from '../../utils/date'
import Daily from '../daily/DailyScreen'
import BasicBudget from './BasicBudgetScreen'

describe.each(['daily', 'budget'] as const)('%s monthly fixed balance', kind => {
  const month = currentMonth()
  const ui = (api: ReturnType<typeof createMockDataAccess>, refreshToken = 0) =>
    <DataProvider implementation={api} refreshToken={refreshToken}>
      {kind === 'daily' ? <Daily date={month + '-01'} go={vi.fn()} /> : <BasicBudget section="basic-fixed" month={month} go={vi.fn()} locked={true} setLocked={vi.fn()} />}
    </DataProvider>

  it('updates monthly remaining after payment changes including zero and empty items', async () => {
    const api = createMockDataAccess(), initial = await api.getBudget(month)
    let remaining = 30000, empty = false
    api.getBudget = vi.fn(async () => ({ ...initial, fixedTotal: empty ? 0 : 75000, items: empty ? [] : [
      { id: '1', name: 'phone', categoryId: null, amount: 50000, paid: 50000 - remaining, remaining, complete: remaining === 0 },
      { id: '2', name: 'subscription', categoryId: null, amount: 25000, paid: 25000, remaining: 0, complete: true },
    ] }))
    const view = render(ui(api))
    await waitFor(() => expect(screen.getByTestId('monthly-fixed-remaining')).toHaveTextContent('30,000원'))
    if (kind === 'daily') expect(screen.getByRole('button', { name: /30,000/ })).toHaveAccessibleName(/\uace0\uc815\uc9c0\ucd9c/)
    for (const [index, next] of [10000, 20000, 50000, 0].entries()) {
      remaining = next
      view.rerender(ui(api, index + 1))
      await waitFor(() => expect(screen.getByTestId('monthly-fixed-remaining')).toHaveTextContent(next.toLocaleString('ko-KR') + '원'))
    }
    empty = true
    view.rerender(ui(api, 5))
    await waitFor(() => expect(api.getBudget).toHaveBeenCalledTimes(6))
    await waitFor(() => expect(screen.getByTestId('monthly-fixed-remaining')).toHaveTextContent('0원'))
  })

  it('hides stale remaining during refetch and failure, then recovers', async () => {
    const api = createMockDataAccess(), initial = await api.getBudget(month)
    const budget = { ...initial, fixedTotal: 10000, items: [
      { id: '1', name: 'phone', categoryId: null, amount: 10000, paid: 0, remaining: 10000, complete: false },
    ] }
    let reject!: (error: Error) => void
    const load = vi.spyOn(api, 'getBudget').mockResolvedValueOnce(budget)
      .mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = fail }))
      .mockResolvedValue(budget)
    const view = render(ui(api))
    await waitFor(() => expect(screen.getByTestId('monthly-fixed-remaining')).toHaveTextContent('10,000원'))
    view.rerender(ui(api, 1))
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2))
    expect(screen.getByTestId('monthly-fixed-remaining')).toHaveTextContent('—')
    await act(async () => reject(new Error('budget unavailable')))
    expect(await screen.findByRole('alert')).toHaveTextContent('budget unavailable')
    expect(screen.getByTestId('monthly-fixed-remaining')).toHaveTextContent('—')
    view.rerender(ui(api, 2))
    await waitFor(() => expect(screen.getByTestId('monthly-fixed-remaining')).toHaveTextContent('10,000원'))
  })
})
