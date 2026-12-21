import {expect,it,vi} from 'vitest'
import {createHttpClient} from '../../api/httpClient'
import {EmailChangeNotSentError,createEmailChangeApi} from './emailChangeApi'
const json=(value:unknown,status=200,headers:Record<string,string>={})=>new Response(JSON.stringify(value),{status,headers})
const csrf=()=>json({token:'csrf',headerName:'X-CSRF-TOKEN'})
const sent={challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:'2026-12-22T00:10:00Z',resendAfterSeconds:60}
const verified={verificationToken:'a'.repeat(43),expiresAt:sent.expiresAt}

it('uses separate email-change endpoints and exact bodies with CSRF, then rotates the token after success',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(sent)).mockResolvedValueOnce(json(verified)).mockResolvedValueOnce(new Response(null,{status:204})).mockResolvedValueOnce(csrf())
 const client=createHttpClient({fetcher}),api=createEmailChangeApi(client)
 const request={newEmail:' New@example.com ',currentPassword:' current password '}
 expect(await api.request(request)).toEqual(sent)
 const confirmation={challengeId:sent.challengeId,code:'001234'}
 expect(await api.confirm(confirmation)).toEqual(verified)
 const change={newEmail:' New@example.com ',verificationToken:verified.verificationToken}
 await expect(api.change(change)).resolves.toBeUndefined()
 expect(fetcher.mock.calls.slice(1).map(([url,options])=>[url,options?.method,JSON.parse(options?.body as string)])).toEqual([
  ['/api/v1/me/email-change/challenges','POST',request],['/api/v1/me/email-change/confirmations','POST',confirmation],['/api/v1/me/email','PUT',change],
 ])
 for(const [,options] of fetcher.mock.calls.slice(1))expect(new Headers(options?.headers).get('X-CSRF-TOKEN')).toBe('csrf')
 await client.csrf()
 expect(fetcher).toHaveBeenCalledTimes(5)
})
it('omits the password for a Google-only request',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(sent))
 await createEmailChangeApi(createHttpClient({fetcher})).request({newEmail:'new@example.com'})
 expect(JSON.parse(fetcher.mock.calls[1][1]?.body as string)).toEqual({newEmail:'new@example.com'})
})
it.each([null,[],{}, {...sent,challengeId:'-'.repeat(36)},{...sent,challengeId:sent.challengeId+'\n'},{...sent,expiresAt:'tomorrow'},{...sent,expiresAt:'2026-12-22'},{...sent,resendAfterSeconds:0},{...sent,resendAfterSeconds:3601},{...sent,resendAfterSeconds:1.5},{...sent,resendAfterSeconds:'60'}])('rejects malformed challenge responses %#',async value=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(value))
 await expect(createEmailChangeApi(createHttpClient({fetcher})).request({newEmail:'new@example.com'})).rejects.toMatchObject({code:'PROTOCOL'})
})
it.each([null,[],{...verified,verificationToken:'short'},{...verified,verificationToken:'!'.repeat(43)},{...verified,verificationToken:verified.verificationToken+'\n'},{...verified,expiresAt:'invalid'}])('rejects malformed proof responses %#',async value=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(value))
 await expect(createEmailChangeApi(createHttpClient({fetcher})).confirm({challengeId:sent.challengeId,code:'001234'})).rejects.toMatchObject({code:'PROTOCOL'})
})
it.each([null,{}, {ok:true}])('does not accept a JSON body as completed email change %#',async value=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json(value))
 const client=createHttpClient({fetcher}),api=createEmailChangeApi(client)
 await expect(api.change({newEmail:'new@example.com',verificationToken:verified.verificationToken})).rejects.toMatchObject({code:'PROTOCOL'})
 await client.csrf()
 expect(fetcher).toHaveBeenCalledTimes(2)
})
it.each([[401,'UNAUTHENTICATED'],[401,'INVALID_CREDENTIALS'],[409,'CONFLICT'],[400,'VALIDATION'],[429,'RATE_LIMITED'],[500,'INTERNAL_ERROR']] as const)('preserves %s errors and performs no automatic resubmission',async(status,code)=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json({code,message:'안내',fieldErrors:[{field:'newEmail',message:'주소 확인'}]},status,{'Retry-After':'60'}))
 await expect(createEmailChangeApi(createHttpClient({fetcher})).request({newEmail:'new@example.com'})).rejects.toMatchObject({status,code,retryAfterSeconds:60,fieldErrors:[{field:'newEmail',message:'주소 확인'}]})
 expect(fetcher).toHaveBeenCalledTimes(2)
})
it('does not submit when CSRF preflight fails',async()=>{
 const fetcher=vi.fn().mockRejectedValue(new Error('offline'))
 await expect(createEmailChangeApi(createHttpClient({fetcher})).request({newEmail:'new@example.com'})).rejects.toMatchObject({code:'NETWORK'})
 expect(fetcher).toHaveBeenCalledTimes(1)
})
it('does not retry an uncertain final write',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockRejectedValueOnce(new Error('offline'))
 await expect(createEmailChangeApi(createHttpClient({fetcher})).change({newEmail:'new@example.com',verificationToken:verified.verificationToken})).rejects.toMatchObject({code:'NETWORK'})
 expect(fetcher).toHaveBeenCalledTimes(2)
})

it('distinguishes failure before sending a final change',async()=>{
 const fetcher=vi.fn().mockRejectedValue(new Error('offline'))
 await expect(createEmailChangeApi(createHttpClient({fetcher})).change({newEmail:'new@example.com',verificationToken:verified.verificationToken})).rejects.toBeInstanceOf(EmailChangeNotSentError)
 expect(fetcher).toHaveBeenCalledTimes(1)
})

it('leaves final-write 401 handling to AuthProvider instead of broadcasting an early invalidation',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(json({code:'UNAUTHENTICATED',message:'expired'},401))
 const client=createHttpClient({fetcher}),listener=vi.fn()
 client.onUnauthorized(listener)
 await expect(createEmailChangeApi(client).change({newEmail:'new@example.com',verificationToken:verified.verificationToken})).rejects.toMatchObject({status:401})
 expect(listener).not.toHaveBeenCalled()
})
