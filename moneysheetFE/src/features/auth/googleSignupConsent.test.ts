import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {clearGoogleSignupConsent,restoreGoogleSignupConsent,saveGoogleSignupConsent} from './googleSignupConsent'
const consent={termsAgreed:true,privacyAgreed:true,ageConfirmed:true}
beforeEach(()=>{sessionStorage.clear();window.history.replaceState(null,'','/?google=login')})
afterEach(()=>{vi.restoreAllMocks();vi.useRealTimers();sessionStorage.clear();window.history.replaceState(null,'','/')})
it('restores explicit consent on the callback and binds it to the signup candidate across refreshes',()=>{
 saveGoogleSignupConsent(consent)
 expect(restoreGoogleSignupConsent('one@gmail.com')).toEqual(consent)
 expect(restoreGoogleSignupConsent('one@gmail.com')).toEqual(consent)
 expect(restoreGoogleSignupConsent('two@gmail.com')).toBeNull()
 expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
})
it('does not reuse consent outside a callback or after explicitly clearing it',()=>{
 saveGoogleSignupConsent(consent);window.history.replaceState(null,'','/')
 expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
 window.history.replaceState(null,'','/?google=login');saveGoogleSignupConsent(consent);clearGoogleSignupConsent()
 expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
})
it('discards expired, future, malformed, incomplete and outdated consent',()=>{
 vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-15T00:00:00Z'))
 saveGoogleSignupConsent(consent);vi.setSystemTime(Date.now()+10*60*1000)
 expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
 saveGoogleSignupConsent(consent);vi.setSystemTime(Date.now()-1)
 expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
 for(const raw of ['{','null',JSON.stringify({...consent,createdAt:Date.now(),termsVersion:'old',privacyPolicyVersion:'old'})]){
  sessionStorage.setItem('moneysheet:google-signup-consent:v1',raw)
  expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
 }
 saveGoogleSignupConsent({...consent,ageConfirmed:false})
 expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
})
it('falls back to asking again when session storage is unavailable',()=>{
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('blocked')})
 expect(()=>saveGoogleSignupConsent(consent)).not.toThrow()
 expect(restoreGoogleSignupConsent('one@gmail.com')).toBeNull()
})
