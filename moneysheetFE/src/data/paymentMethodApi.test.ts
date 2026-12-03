import { expect, it, vi } from 'vitest'
import { createHttpClient } from '../api/httpClient'
import { createPaymentMethodApi } from './paymentMethodApi'
import { createMockDataAccess } from './mock/createMockDataAccess'

function setup(value: unknown, status = 200) {
  const requests: { path: string; method: string; body: unknown; headers: Headers }[] = []
  const fetcher = vi.fn(async (url: RequestInfo | URL, options?: RequestInit) => {
    if (String(url).endsWith('/auth/csrf')) {
      return new Response(JSON.stringify({ token: 'csrf', headerName: 'X-CSRF-TOKEN' }))
    }
    requests.push({
      path: String(url),
      method: options?.method ?? 'GET',
      body: options?.body ? JSON.parse(String(options.body)) : null,
      headers: new Headers(options?.headers),
    })
    return new Response(status === 204 ? null : JSON.stringify(value), { status })
  })
  return { api: createPaymentMethodApi(createHttpClient({ fetcher })), requests }
}

it('lists payment methods and validates positive integer IDs and names', async () => {
  const { api, requests } = setup({
    items: [
      { id: '1', name: '신용카드', direction: 'expense' },
      { id: '2', name: '체크카드', direction: 'expense' },
    ],
  })
  expect(await api.getPaymentMethods()).toEqual([
    { id: '1', name: '신용카드', direction: 'expense' },
    { id: '2', name: '체크카드', direction: 'expense' },
  ])
  expect(requests[0].path).toBe('/api/v1/payment-methods?direction=expense')

  for (const invalidPayload of [
    {},
    { items: [{ id: '0', name: '현금', direction: 'expense' }] },
    { items: [{ id: '1', name: '', direction: 'expense' }] },
    { items: [{ id: '1', name: 'a'.repeat(101) }] },
  ]) {
    await expect(setup(invalidPayload).api.getPaymentMethods()).rejects.toMatchObject({ code: 'PROTOCOL' })
  }
})

it('creates and updates payment methods with trimmed names and CSRF protection', async () => {
  const created = setup({ id: '12', name: '교통카드', direction: 'expense' })
  expect(await created.api.createPaymentMethod({ name: '  교통카드  ' })).toEqual({ id: '12', name: '교통카드', direction: 'expense' })
  expect(created.requests[0]).toMatchObject({
    path: '/api/v1/payment-methods',
    method: 'POST',
    body: { name: '교통카드', direction: 'expense' },
  })
  expect(created.requests[0].headers.get('X-CSRF-TOKEN')).toBe('csrf')

  const updated = setup({ id: '12', name: '모바일카드', direction: 'expense' })
  expect(await updated.api.updatePaymentMethod('12', { name: '  모바일카드  ' })).toEqual({ id: '12', name: '모바일카드', direction: 'expense' })
  expect(updated.requests[0]).toMatchObject({
    path: '/api/v1/payment-methods/12',
    method: 'PATCH',
    body: { name: '모바일카드' },
  })
})

it('rejects empty or oversized names locally before sending HTTP requests', async () => {
  const { api, requests } = setup({ id: '1', name: '현금', direction: 'expense' })
  for (const bad of ['', '   ', '가'.repeat(101)]) {
    await expect(api.createPaymentMethod({ name: bad })).rejects.toMatchObject({ code: 'VALIDATION' })
    await expect(api.updatePaymentMethod('1', { name: bad })).rejects.toMatchObject({ code: 'VALIDATION' })
  }
  await expect(api.updatePaymentMethod('bad-id', { name: '현금' })).rejects.toMatchObject({ code: 'VALIDATION' })
  expect(requests).toHaveLength(0)
})

it('supports default items, case-insensitive reuse, and conflict checks in mock data access', async () => {
  const mock = createMockDataAccess()
  const initial = await mock.getPaymentMethods()
  expect(initial.map(item => item.name)).toEqual(['신용카드', '체크카드', '현금'])

  const card = await mock.createPaymentMethod({ name: '  Card  ' })
  expect(await mock.createPaymentMethod({ name: 'card' })).toEqual(card)
  expect(await mock.updatePaymentMethod(card.id, { name: 'Card' })).toEqual(card)
  await expect(mock.updatePaymentMethod(card.id, { name: '현금' })).rejects.toMatchObject({ code: 'CONFLICT' })
  await expect(mock.updatePaymentMethod('999', { name: '기타' })).rejects.toMatchObject({ code: 'NOT_FOUND' })
})


it('deletes with empty 204, CSRF, validation and missing-target errors', async () => {
  const { api, requests } = setup(null, 204)
  await expect(api.deletePaymentMethod('12')).resolves.toBeUndefined()
  expect(requests[0]).toMatchObject({ path: '/api/v1/payment-methods/12', method: 'DELETE', body: null })
  expect(requests[0].headers.get('X-CSRF-TOKEN')).toBe('csrf')
  await expect(api.deletePaymentMethod('bad-id')).rejects.toMatchObject({ code: 'VALIDATION' })
  expect(requests).toHaveLength(1)
  await expect(setup({ code: 'NOT_FOUND', message: 'missing' }, 404).api.deletePaymentMethod('99')).rejects.toMatchObject({ status: 404 })
})

it('deletes default and custom methods while retaining records and monetary totals', async () => {
  let seq = 100
  const mock = createMockDataAccess({ today: () => '2026-12-03', createId: () => String(++seq) })
  const base = { date: '2026-12-03', time: '12:00', title: 'linked', amount: 100, direction: 'expense' as const, categoryId: null, completedOn: null, paymentMethodId: '1' }
  const linked = await Promise.all((['transactions', 'memos', 'fixed-pay'] as const).map(kind => mock.createRecord({ kind, managementMonth: '2026-12', input: { ...base, ...(kind === 'fixed-pay' ? { budgetItemId: 'rent' } : {}) } }).then(record => ({ kind, record }))))
  const unrelated = await mock.createRecord({ kind: 'transactions', managementMonth: '2026-12', input: { ...base, paymentMethodId: '2' } })
  const before = await mock.getMonthly('2026-12')
  await mock.deletePaymentMethod('1')
  for (const { kind, record } of linked) expect(await mock.getRecord(kind, '2026-12', record.id)).toEqual({ ...record, paymentMethodId: null })
  expect(await mock.getRecord('transactions', '2026-12', unrelated.id)).toEqual(unrelated)
  expect(await mock.getMonthly('2026-12')).toEqual(before)
  expect(await mock.getPaymentMethods()).not.toContainEqual({ id: '1', name: '신용카드', direction: 'expense' })
  await expect(mock.deletePaymentMethod('1')).rejects.toMatchObject({ code: 'NOT_FOUND' })
  await expect(mock.deletePaymentMethod('unknown')).rejects.toMatchObject({ code: 'NOT_FOUND' })
  const custom = await mock.createPaymentMethod({ name: 'custom' })
  await mock.deletePaymentMethod(custom.id)
  expect(await mock.getPaymentMethods()).not.toContainEqual(custom)
})

it('keeps income and expense methods independent and clears Monthly references on deletion', async () => {
  const api = createMockDataAccess({ today: () => '2026-12-03' })
  const income = await api.getPaymentMethods('income')
  expect(income.map(row => row.name).sort()).toEqual(['체크카드', '계좌이체', '현금'].sort())
  const cash = income.find(row => row.name === '현금')!
  const expenseCash = (await api.getPaymentMethods('expense')).find(row => row.name === '현금')!
  expect(cash.id).not.toBe(expenseCash.id)
  expect(await api.createPaymentMethod({ name: '현금', direction: 'income' })).toEqual(cash)
  const draft = {date:'2026-12-03',time:'12:00',title:'income',amount:100,direction:'income' as const,categoryId:null,completedOn:null,paymentMethodId:cash.id}
  const row = await api.createRecord({kind:'income',managementMonth:'2026-12',input:draft})
  await expect(api.createRecord({kind:'income',managementMonth:'2026-12',input:{...draft,paymentMethodId:expenseCash.id}})).rejects.toMatchObject({code:'VALIDATION'})
  await api.deletePaymentMethod(cash.id)
  expect(await api.getRecord('income','2026-12',row.id)).toMatchObject({amount:100,paymentMethodId:null})
})
