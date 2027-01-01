import {describe,it,expect,vi} from 'vitest'
import {ApiError,createHttpClient} from '../api/httpClient'
import {createAccountPolicyApi,parseAccountPolicy} from './accountPolicyApi'

describe('account policy contract',()=>{
 it.each([true,false])('accepts consistent policy for changesAllowed=%s',allowed=>{
  const value={userId:'9223372036854775807',changesAllowed:allowed,reason:allowed?null:'DEMO_ACCOUNT_PROTECTED'}
  expect(parseAccountPolicy(value)).toEqual(value)
 })
 it.each([null,[],{}, {userId:1,changesAllowed:true,reason:null},
  {userId:'9223372036854775808',changesAllowed:true,reason:null},
  {userId:'1',changesAllowed:'false',reason:null},{userId:'1',changesAllowed:true},
  {userId:'1',changesAllowed:true,reason:'DEMO_ACCOUNT_PROTECTED'},
  {userId:'1',changesAllowed:false,reason:null},
  {userId:'1',changesAllowed:false,reason:'unknown'}])('rejects malformed policy %j',value=>{
  expect(()=>parseAccountPolicy(value)).toThrow(ApiError)
 })
 it('checks the authenticated owner and uses the shared session contract',async()=>{
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({userId:'2',changesAllowed:true,reason:null})))
  const api=createAccountPolicyApi(createHttpClient({fetcher}))
  await expect(api.read('1')).rejects.toMatchObject({code:'SESSION_CHANGED'})
  expect(fetcher.mock.calls[0][0]).toBe('/api/v1/me/account-policy')
  expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:'same-origin',method:'GET'})
 })
 it('does not treat lookup errors as permission to change',async()=>{
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({code:'INTERNAL_ERROR',message:'failed',fieldErrors:[]}),{status:500}))
  await expect(createAccountPolicyApi(createHttpClient({fetcher})).read('1')).rejects.toMatchObject({status:500})
 })
})

it('keeps an independent policy 401 from clearing the application session',async()=>{
 const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({code:'UNAUTHENTICATED',message:'expired'}),{status:401}))
 const client=createHttpClient({fetcher}),unauthorized=vi.fn();client.onUnauthorized(unauthorized)
 await expect(createAccountPolicyApi(client).read('1')).rejects.toMatchObject({status:401})
 expect(unauthorized).not.toHaveBeenCalled()
})
