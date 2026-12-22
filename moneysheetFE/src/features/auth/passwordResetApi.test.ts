import {expect,it,vi} from 'vitest'
import {createHttpClient} from '../../api/httpClient'
import {createPasswordResetApi,PasswordResetNotSentError} from './passwordResetApi'
const json=(value:unknown,status=200,headers:Record<string,string>={})=>new Response(JSON.stringify(value),{status,headers})
const csrf=()=>json({token:'test',headerName:'X-CSRF-TOKEN'})
const sent={challengeId:'11111111-1111-4111-8111-111111111111',expiresAt:'2026-12-22T12:10:00Z',resendAfterSeconds:60}
const verified={verificationToken:'a'.repeat(43),expiresAt:sent.expiresAt}
it('uses purpose-specific bodies and CSRF without automatically logging in',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(sent)).mockResolvedValueOnce(json(verified)).mockResolvedValueOnce(new Response(null,{status:204})).mockResolvedValueOnce(csrf())
 const client=createHttpClient({fetcher}),api=createPasswordResetApi(client)
 expect(await api.request('person@example.com')).toEqual(sent)
 expect(await api.confirm({email:'person@example.com',challengeId:sent.challengeId,code:'001234'})).toEqual(verified)
 await api.complete({email:'person@example.com',verificationToken:verified.verificationToken,newPassword:'DifferentSecret123'})
 expect(fetcher.mock.calls.slice(1).map(([url,options])=>[url,JSON.parse(options!.body as string)])).toEqual([
  ['/api/v1/auth/password-resets',{email:'person@example.com'}],
  ['/api/v1/auth/password-resets/confirmations',{email:'person@example.com',challengeId:sent.challengeId,code:'001234'}],
  ['/api/v1/auth/password-resets/completion',{email:'person@example.com',verificationToken:verified.verificationToken,newPassword:'DifferentSecret123'}],
 ])
 for(const [,options] of fetcher.mock.calls.slice(1))expect(new Headers(options!.headers).get('X-CSRF-TOKEN')).toBe('test')
 await client.csrf();expect(fetcher).toHaveBeenCalledTimes(5)
})
it.each([null,[],{}, {...sent,challengeId:'-'.repeat(36)},{...sent,challengeId:sent.challengeId+'\n'},{...sent,expiresAt:'2026-02-31T12:00:00Z'},{...sent,expiresAt:'2026-12-22'},{...sent,resendAfterSeconds:0},{...sent,resendAfterSeconds:1.5},{...sent,resendAfterSeconds:3601}])('rejects malformed send responses %#',async value=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(value))
 await expect(createPasswordResetApi(createHttpClient({fetcher})).request('person@example.com')).rejects.toMatchObject({code:'PROTOCOL'})
})
it.each([null,[],{...verified,verificationToken:'short'},{...verified,verificationToken:'!'.repeat(43)},{...verified,verificationToken:verified.verificationToken+'\n'},{...verified,expiresAt:'invalid'}])('rejects malformed confirmation responses %#',async value=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(value))
 await expect(createPasswordResetApi(createHttpClient({fetcher})).confirm({email:'person@example.com',challengeId:sent.challengeId,code:'001234'})).rejects.toMatchObject({code:'PROTOCOL'})
})
it.each([[400,'VALIDATION'],[403,'CSRF_INVALID'],[429,'RATE_LIMITED'],[500,'INTERNAL_ERROR']] as const)('preserves %s errors and never resubmits',async(status,code)=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json({code,message:'안내'},status,{'Retry-After':'15'})).mockResolvedValueOnce(csrf())
 const api=createPasswordResetApi(createHttpClient({fetcher}))
 await expect(api.request('person@example.com')).rejects.toMatchObject({status,code,retryAfterSeconds:15})
 expect(fetcher.mock.calls.filter(([url])=>url==='/api/v1/auth/password-resets')).toHaveLength(1)
})
it('does not submit completion when CSRF preflight fails',async()=>{
 const fetcher=vi.fn().mockRejectedValue(new Error('offline'))
 const api=createPasswordResetApi(createHttpClient({fetcher}))
 await expect(api.complete({email:'person@example.com',verificationToken:verified.verificationToken,newPassword:'DifferentSecret123'})).rejects.toBeInstanceOf(PasswordResetNotSentError)
 expect(fetcher).toHaveBeenCalledTimes(1)
})
it('rejects a completion response body',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json({ok:true}))
 await expect(createPasswordResetApi(createHttpClient({fetcher})).complete({email:'person@example.com',verificationToken:verified.verificationToken,newPassword:'DifferentSecret123'})).rejects.toMatchObject({code:'PROTOCOL'})
})
