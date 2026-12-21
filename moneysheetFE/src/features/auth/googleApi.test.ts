import {expect,it,vi} from 'vitest'
import {createHttpClient} from '../../api/httpClient'
import {createGoogleApi,GOOGLE_AUTHORIZATION_URL,isGoogleAuthorizationUrl} from './googleApi'
const json=(value:unknown)=>new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}})
it('only follows the fixed server authorization path and uses CSRF for start',async()=>{
 const fetcher=vi.fn().mockResolvedValueOnce(json({token:'csrf',headerName:'X-CSRF-TOKEN'})).mockResolvedValueOnce(json({authorizationUrl:GOOGLE_AUTHORIZATION_URL}))
 const api=createGoogleApi(createHttpClient({fetcher}));expect(await api.start({purpose:'login',rememberMe:true})).toBe(GOOGLE_AUTHORIZATION_URL)
 expect(new Headers(fetcher.mock.calls[1][1].headers).get('X-CSRF-TOKEN')).toBe('csrf')
 expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({purpose:'login',rememberMe:true})
})
it.each(['https://evil.example/','//evil.example/','javascript:alert(1)'])('rejects unexpected authorization redirect: %s',async authorizationUrl=>{
 const api=createGoogleApi(createHttpClient({fetcher:vi.fn().mockResolvedValueOnce(json({token:'csrf',headerName:'X-CSRF-TOKEN'})).mockResolvedValueOnce(json({authorizationUrl}))}))
 await expect(api.start({purpose:'login'})).rejects.toMatchObject({code:'PROTOCOL'})
})
it('rejects malformed status rather than inventing authenticated state',async()=>{
 const api=createGoogleApi(createHttpClient({fetcher:vi.fn().mockResolvedValue(json({enabled:true,status:'authenticated',email:null,emailVerificationRequired:false}))}))
 await expect(api.status()).rejects.toMatchObject({code:'PROTOCOL'})
})
it('loads signup status and keeps Google proofs out of request bodies',async()=>{
 const status={enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,resultId:'11111111-1111-4111-8111-111111111111'}
 const fetcher=vi.fn().mockResolvedValueOnce(json(status)).mockResolvedValueOnce(json({token:'csrf',headerName:'X-CSRF-TOKEN'})).mockResolvedValueOnce(json({id:'7'}))
 const api=createGoogleApi(createHttpClient({fetcher}));expect(await api.status()).toEqual(status)
 const input={resultId:status.resultId,nickname:'Name',termsAgreed:true,termsVersion:'2026-12-01',privacyAgreed:true,privacyPolicyVersion:'2026-12-01',ageConfirmed:true}
 await api.signup(input);expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual(input)
})

it.each([{name:123},{name:'x'.repeat(51)},{hasPhoto:'https://evil.invalid/picture'}])('rejects malformed profile hints %j',async extra=>{
 const value={enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,...extra};const api=createGoogleApi(createHttpClient({fetcher:vi.fn().mockResolvedValue(json(value))}));
 await expect(api.status()).rejects.toMatchObject({code:'PROTOCOL'});
})

it.each(['link','reauth'] as const)('sends an explicit false rememberMe for %s',async purpose=>{
 const fetcher=vi.fn().mockResolvedValueOnce(json({token:'csrf',headerName:'X-CSRF-TOKEN'})).mockResolvedValueOnce(json({authorizationUrl:GOOGLE_AUTHORIZATION_URL}))
 const api=createGoogleApi(createHttpClient({fetcher}))
 const input=purpose==='link'?{purpose,currentPassword:'synthetic-password'}:{purpose}
 await api.start(input)
 expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({...input,rememberMe:false})
})
it('uses the same UTF-16 name boundary as the server and signup inputs',async()=>{
 for(const count of [25,26]){
  const value={enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'😀'.repeat(count)};
  const a=createGoogleApi(createHttpClient({fetcher:vi.fn().mockResolvedValue(json(value))}));
  if(count===25)await expect(a.status()).resolves.toEqual(value);else await expect(a.status()).rejects.toMatchObject({code:'PROTOCOL'})
 }
})

it.each(['wrong',123,'11111111-1111-4111-8111-111111111111\n','-'.repeat(36),'a'.repeat(36),'1111111-11111-4111-8111-111111111111','11111111-1111-4111-8111-11111111111g'])('rejects invalid signup result identifier %s',async resultId=>{
 const api=createGoogleApi(createHttpClient({fetcher:vi.fn().mockResolvedValue(json({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,resultId}))}));await expect(api.status()).rejects.toMatchObject({code:'PROTOCOL'});
})

it.each(['abcdef12-3456-789a-bcde-f0123456789a','ABCDEF12-3456-789A-BCDE-F0123456789A'])('accepts hexadecimal UUID separators and preserves the result ID %s',async resultId=>{
 const status={enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,resultId}
 const api=createGoogleApi(createHttpClient({fetcher:vi.fn().mockResolvedValue(json(status))}));expect(await api.status()).toEqual(status)
})

it('accepts only the fixed Google path with one UUID attempt',()=>{
 const url=GOOGLE_AUTHORIZATION_URL+'?attempt=12345678-1234-4234-8234-123456789012'
 expect(isGoogleAuthorizationUrl(url)).toBe(true)
 for(const invalid of [url+'&extra=x',url+'&attempt=x',url+'#x',url+'\n',url.replace('?attempt=','?other='),url.replace('12345678-1234','bad'), 'https://evil.example'+url])expect(isGoogleAuthorizationUrl(invalid)).toBe(false)
})

it('supports the email-change purpose and its separate verification status',async()=>{
 const status={enabled:true,status:'email_change_verified',email:'linked@example.com',emailVerificationRequired:false}
 const fetcher=vi.fn().mockResolvedValueOnce(json(status)).mockResolvedValueOnce(json({token:'csrf',headerName:'X-CSRF-TOKEN'})).mockResolvedValueOnce(json({authorizationUrl:GOOGLE_AUTHORIZATION_URL}))
 const api=createGoogleApi(createHttpClient({fetcher}))
 expect(await api.status()).toEqual(status)
 await api.start({purpose:'email_change'})
 expect(JSON.parse(fetcher.mock.calls[2][1].body)).toEqual({purpose:'email_change',rememberMe:false})
})

it.each(['login','link','reauth','email_change'] as const)('invalidates an old email return when a %s attempt replaces it',async purpose=>{
 const {saveEmailChangeReturn,emailChangeReturn,isEmailChangeReturn}=await import('../account/emailChangeReturn')
 try{
  saveEmailChangeReturn('1','new@example.com')
  history.replaceState(null,'','/?google=account')
  const fetcher=vi.fn().mockResolvedValueOnce(json({token:'csrf',headerName:'X-CSRF-TOKEN'})).mockResolvedValueOnce(json({authorizationUrl:GOOGLE_AUTHORIZATION_URL}))
  await createGoogleApi(createHttpClient({fetcher})).start({purpose})
  expect(emailChangeReturn()!==null).toBe(purpose==='email_change')
  expect(isEmailChangeReturn()).toBe(purpose==='email_change')
 }finally{sessionStorage.clear();history.replaceState(null,'','/')}
})
