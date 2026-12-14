import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHttpClient, ApiError } from './httpClient'
const json = (body: unknown, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } })
afterEach(() => vi.useRealTimers())

it('preserves an explicit creation key across manual retries without automatically resending', async () => {
 let posts=0
 const fetcher=vi.fn(async (url:RequestInfo|URL,_options?:RequestInit)=>{
  if(String(url).endsWith('/auth/csrf')) return json({token:'csrf',headerName:'X-CSRF-TOKEN'})
  if(++posts===1) throw new TypeError('response lost')
  return json({id:'1'})
 })
 const client=createHttpClient({fetcher}),options={idempotencyKey:'a0f71aa0-8f45-4972-a31f-9629c557e353'}
 await expect(client.post('/months/2026-11/transactions',{amount:1},options)).rejects.toMatchObject({code:'NETWORK'})
 expect(posts).toBe(1)
 await client.post('/months/2026-11/transactions',{amount:1},options)
 const requests=fetcher.mock.calls.filter(([url])=>!String(url).endsWith('/auth/csrf'))
 expect(requests).toHaveLength(2)
 for(const [,init] of requests) expect(new Headers(init?.headers).get('Idempotency-Key')).toBe(options.idempotencyKey)
})
describe('HTTP/CSRF contract', () => {
  it('sends same-origin cookies and coalesces concurrent CSRF reads', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ token: 'csrf-one', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(json({ ok: true })).mockResolvedValueOnce(json({ ok: true }))
    const api = createHttpClient({ fetcher })
    await Promise.all([api.post('/auth/signup', { password: ' untrimmed password ' }), api.post('/auth/login', {})])
    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(fetcher.mock.calls[0][0]).toBe('/api/v1/auth/csrf')
    for (const [, init] of fetcher.mock.calls.slice(1)) {
      expect(init.credentials).toBe('same-origin')
      expect(new Headers(init.headers).get('X-CSRF-TOKEN')).toBe('csrf-one')
    }
    expect(fetcher.mock.calls[1][1].body).toContain(' untrimmed password ')
  })
  it('refreshes rejected CSRF but never automatically repeats a write', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ token: 'old', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(json({ code: 'CSRF_INVALID', message: 'invalid', fieldErrors: [], traceId: 'trace' }, 403))
      .mockResolvedValueOnce(json({ token: 'fresh', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    const api = createHttpClient({ fetcher })
    await expect(api.post('/auth/logout')).rejects.toMatchObject({ status: 403, code: 'CSRF_INVALID' })
    expect(fetcher.mock.calls.filter(([, init]) => init.method === 'POST')).toHaveLength(1)
    await api.post('/auth/logout')
    expect(new Headers(fetcher.mock.calls.at(-1)![1].headers).get('X-CSRF-TOKEN')).toBe('fresh')
  })
  it('keeps structured errors and Retry-After while excluding credentials failures from expiry events', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ code: 'RATE_LIMITED', message: 'limited', fieldErrors: [], traceId: 't' }, 429, { 'Retry-After': '60' }))
      .mockResolvedValueOnce(json({ code: 'UNAUTHENTICATED', message: 'expired' }, 401))
      .mockResolvedValueOnce(json({ code: 'INVALID_CREDENTIALS', message: 'bad' }, 401))
    const api = createHttpClient({ fetcher }); const expired = vi.fn(); api.onUnauthorized(expired)
    await expect(api.get('/me')).rejects.toMatchObject({ retryAfterSeconds: 60, traceId: 't' })
    await expect(api.get('/me')).rejects.toBeInstanceOf(ApiError)
    await expect(api.get('/me')).rejects.toBeInstanceOf(ApiError)
    expect(expired).toHaveBeenCalledTimes(1)
  })
  it('does not use a stale CSRF response after invalidation', async () => {
    let resolve!: (response: Response) => void
    const fetcher = vi.fn().mockImplementationOnce(() => new Promise<Response>(done => { resolve = done }))
    const api = createHttpClient({ fetcher }); const pending = api.post('/auth/signup', {})
    api.invalidateCsrf(); resolve(json({ token: 'stale', headerName: 'X-CSRF-TOKEN' }))
    await expect(pending).rejects.toMatchObject({ code: 'SESSION_CHANGED' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it('aborts timed out requests and reports a safe network error', async () => {
    vi.useFakeTimers()
    const fetcher = vi.fn((_url, init) => new Promise<Response>((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
    }))
    const api = createHttpClient({ fetcher, timeoutMs: 10 })
    const pending = expect(api.get('/me')).rejects.toMatchObject({ code: 'NETWORK' })
    await vi.advanceTimersByTimeAsync(11); await pending
  })

  it('does not expire a new session when an older request returns 401', async () => {
    let done!: (response: Response) => void
    const fetcher = vi.fn().mockImplementationOnce(() => new Promise<Response>(resolve => { done = resolve }))
    const api = createHttpClient({ fetcher }); const expired = vi.fn(); api.onUnauthorized(expired)
    const old = api.get('/me'); api.invalidateCsrf()
    done(json({ code: 'UNAUTHENTICATED', message: 'old session' }, 401))
    await expect(old).rejects.toMatchObject({ status: 401 })
    expect(expired).not.toHaveBeenCalled()
  })

  it('leaves writes unrepeated even when CSRF refresh fails, then fetches a new token on explicit retry', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(json({ token: 'old', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(json({ code: 'CSRF_INVALID', message: 'invalid' }, 403))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(json({ token: 'recovered', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    const api = createHttpClient({ fetcher })
    await expect(api.post('/auth/logout')).rejects.toMatchObject({ code: 'CSRF_INVALID' })
    expect(fetcher.mock.calls.filter(([, init]) => init.method === 'POST')).toHaveLength(1)
    await api.post('/auth/logout')
    expect(new Headers(fetcher.mock.calls.at(-1)![1].headers).get('X-CSRF-TOKEN')).toBe('recovered')
  })
})

it('routes only migrated budget, summary and analysis operations through v2 with shared v1 CSRF', async () => {
 const fetcher=vi.fn(async (url: RequestInfo|URL, _options?: RequestInit) => String(url).endsWith('/auth/csrf')
  ? json({token:'shared',headerName:'X-CSRF-TOKEN'}) : json({ok:true}))
 const api=createHttpClient({fetcher})
 for(const path of ['/months/2026-12/budget','/months/2026-12/budget-items/1','/summaries/daily?date=2026-12-01','/months/2026-12/analysis','/analysis/months'])await api.get(path)
 await api.put('/months/2026-12/living-budget',{weekday:1,saturday:1,sunday:1,paymentMode:'monthStart'})
 await api.get('/months/2026-12/transactions')
 await api.get('/payment-methods?direction=expense')
 expect(fetcher.mock.calls.map(([url])=>url)).toEqual([
  '/api/v2/months/2026-12/budget','/api/v2/months/2026-12/budget-items/1',
  '/api/v2/summaries/daily?date=2026-12-01','/api/v2/months/2026-12/analysis','/api/v2/analysis/months',
  '/api/v1/auth/csrf','/api/v2/months/2026-12/living-budget','/api/v1/months/2026-12/transactions',
  '/api/v1/payment-methods?direction=expense'])
 expect(new Headers(fetcher.mock.calls[6][1]?.headers).get('X-CSRF-TOKEN')).toBe('shared')
})
