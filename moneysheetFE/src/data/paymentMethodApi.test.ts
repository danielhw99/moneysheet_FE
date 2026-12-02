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
    return new Response(JSON.stringify(value), { status })
  })
  return { api: createPaymentMethodApi(createHttpClient({ fetcher })), requests }
}

it('lists payment methods and validates positive integer IDs and names', async () => {
  const { api, requests } = setup({
    items: [
      { id: '1', name: '신용카드' },
      { id: '2', name: '체크카드' },
    ],
  })
  expect(await api.getPaymentMethods()).toEqual([
    { id: '1', name: '신용카드' },
    { id: '2', name: '체크카드' },
  ])
  expect(requests[0].path).toBe('/api/v1/payment-methods')

  for (const invalidPayload of [
    {},
    { items: [{ id: '0', name: '현금' }] },
    { items: [{ id: '1', name: '' }] },
    { items: [{ id: '1', name: 'a'.repeat(101) }] },
  ]) {
    await expect(setup(invalidPayload).api.getPaymentMethods()).rejects.toMatchObject({ code: 'PROTOCOL' })
  }
})

it('creates and updates payment methods with trimmed names and CSRF protection', async () => {
  const created = setup({ id: '12', name: '교통카드' })
  expect(await created.api.createPaymentMethod({ name: '  교통카드  ' })).toEqual({ id: '12', name: '교통카드' })
  expect(created.requests[0]).toMatchObject({
    path: '/api/v1/payment-methods',
    method: 'POST',
    body: { name: '교통카드' },
  })
  expect(created.requests[0].headers.get('X-CSRF-TOKEN')).toBe('csrf')

  const updated = setup({ id: '12', name: '모바일카드' })
  expect(await updated.api.updatePaymentMethod('12', { name: '  모바일카드  ' })).toEqual({ id: '12', name: '모바일카드' })
  expect(updated.requests[0]).toMatchObject({
    path: '/api/v1/payment-methods/12',
    method: 'PATCH',
    body: { name: '모바일카드' },
  })
})

it('rejects empty or oversized names locally before sending HTTP requests', async () => {
  const { api, requests } = setup({ id: '1', name: '현금' })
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
