import {describe,it,expect,vi} from 'vitest'
import {ApiError,createHttpClient} from '../api/httpClient'
import {createDemoAdminApi,parseDemoAccount} from './demoAdminApi'

const info={userId:'7',email:'demo@example.com',changesAllowed:false,revision:1,baselineSaved:true}
const target={expectedUserId:'7',revision:1}
const csrf={token:'test-csrf',headerName:'X-CSRF-TOKEN'}
function setup(value:unknown={...info,revision:2},status=200){
 const fetcher=vi.fn(async(url:RequestInfo|URL)=>{
  if(String(url).endsWith('/auth/csrf'))return new Response(JSON.stringify(csrf))
  return new Response(status===204?null:JSON.stringify(value),{status})
 })
 return {fetcher,api:createDemoAdminApi(createHttpClient({fetcher}))}
}
describe('demo admin contract',()=>{
 it('parses the designated account without granting permissions by default',async()=>{
  const {api,fetcher}=setup(info)
  expect(await api.read()).toEqual(info)
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(fetcher.mock.calls[0][0]).toBe('/api/v1/admin/demo-account')
 })
 it.each([null,[],{}, {...info,userId:'0'},{...info,userId:'1\n'},
  {...info,userId:'9223372036854775808'}, {...info,email:''},
  {...info,changesAllowed:0}, {...info,revision:0},{...info,revision:1.5},
  {...info,revision:Number.MAX_SAFE_INTEGER+1},{...info,revision:'1'}])('rejects malformed response %j',value=>{
  expect(()=>parseDemoAccount(value)).toThrow(ApiError)
 })
 it('sends only the confirmed owner, revision and setting with CSRF',async()=>{
  const {api,fetcher}=setup({...info,revision:2,changesAllowed:true})
  expect((await api.update({...target,changesAllowed:true})).changesAllowed).toBe(true)
  const [url,request]=fetcher.mock.calls[1] as unknown as [string,RequestInit]
  expect(url).toBe('/api/v1/admin/demo-account')
  expect(request).toMatchObject({method:'PUT',credentials:'same-origin'})
  expect(new Headers(request.headers).get('X-CSRF-TOKEN')).toBe(csrf.token)
  expect(JSON.parse(request.body as string)).toEqual({...target,changesAllowed:true})
 })
 it('uses POST with confirmed owner and revision for reset even while changes are blocked',async()=>{
  const {api,fetcher}=setup()
  expect(await api.reset(target)).toEqual({...info,revision:2})
  const [url,request]=fetcher.mock.calls[1] as unknown as [string,RequestInit]
  expect(url).toBe('/api/v1/admin/demo-account/restore')
  expect(request.method).toBe('POST')
  expect(JSON.parse(request.body as string)).toEqual(target)
 })
 it.each([401,403,404,409,500])('preserves HTTP %s without automatic retry',async status=>{
  const {api,fetcher}=setup({code:status===409?'CONFLICT':'FORBIDDEN',message:'failed',fieldErrors:[]},status)
  await expect(api.reset(target)).rejects.toMatchObject({status})
  expect(fetcher).toHaveBeenCalledTimes(2)
 })
 it('propagates session invalidation to the administrator subscriber',async()=>{
  const {api}=setup({code:'UNAUTHENTICATED',message:'expired',fieldErrors:[]},401)
  const expired=vi.fn();api.onUnauthorized(expired)
  await expect(api.read()).rejects.toMatchObject({status:401})
  expect(expired).toHaveBeenCalledTimes(1)
 })
 it.each([{...info,userId:'8',revision:2},{...info,revision:1},{...info,revision:3},null])('rejects mismatched or ambiguous reset result %j',async value=>{
  await expect(setup(value).api.reset(target)).rejects.toMatchObject({code:'PROTOCOL'})
 })
 it('rejects a successful response with a different saved setting',async()=>{
  await expect(setup({...info,revision:2}).api.update({...target,changesAllowed:true})).rejects.toMatchObject({code:'PROTOCOL'})
 })
 it('rejects an empty success response and never resubmits a reset',async()=>{
  const {api,fetcher}=setup(null,204)
  await expect(api.reset(target)).rejects.toMatchObject({code:'PROTOCOL'})
  expect(fetcher).toHaveBeenCalledTimes(2)
 })
 it('keeps reset retry explicit after a CSRF rejection',async()=>{
  const {api,fetcher}=setup({code:'CSRF_INVALID',message:'retry',fieldErrors:[]},403)
  await expect(api.reset(target)).rejects.toMatchObject({code:'CSRF_INVALID'})
  const urls=fetcher.mock.calls.map(call=>String(call[0]))
  expect(urls.filter(url=>url.endsWith('/restore'))).toHaveLength(1)
  expect(urls.filter(url=>url.endsWith('/csrf'))).toHaveLength(2)
 })
 it('does not retry an uncertain reset after network failure',async()=>{
  const fetcher=vi.fn(async(url:RequestInfo|URL)=>{
   if(String(url).endsWith('/csrf'))return new Response(JSON.stringify(csrf))
   throw new TypeError('connection lost')
  })
  await expect(createDemoAdminApi(createHttpClient({fetcher})).reset(target)).rejects.toBeInstanceOf(ApiError)
  expect(fetcher.mock.calls.filter(call=>String(call[0]).endsWith('/restore'))).toHaveLength(1)
 })
 it('does not issue requests for invalid target inputs',async()=>{
  const {api,fetcher}=setup()
  for(const input of [{...target,revision:0},{...target,revision:Number.MAX_SAFE_INTEGER},{...target,expectedUserId:'01'}]){
   await expect(api.reset(input)).rejects.toBeInstanceOf(ApiError)
  }
  await expect(api.update({...target,changesAllowed:'false' as unknown as boolean})).rejects.toBeInstanceOf(ApiError)
  expect(fetcher).not.toHaveBeenCalled()
 })
})

it('captures only the confirmed account with CSRF and validates saved baseline acknowledgement',async()=>{
 const {api,fetcher}=setup({...info,revision:2})
 expect(await api.capture(target)).toEqual({...info,revision:2})
 const [url,request]=fetcher.mock.calls[1] as unknown as [string,RequestInit]
 expect(url).toBe('/api/v1/admin/demo-account/baseline')
 expect(request.method).toBe('POST')
 expect(JSON.parse(request.body as string)).toEqual(target)
 await expect(setup({...info,baselineSaved:false,revision:2}).api.capture(target)).rejects.toMatchObject({code:'PROTOCOL'})
 expect(()=>parseDemoAccount({...info,baselineSaved:'true'})).toThrow(ApiError)
})
