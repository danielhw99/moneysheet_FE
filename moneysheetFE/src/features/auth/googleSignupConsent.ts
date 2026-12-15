import type {SignupConsent} from './SignupConsentDialog'
import {SIGNUP_PRIVACY_VERSION,SIGNUP_TERMS_VERSION} from '../legal/legalDocuments'

const key='moneysheet:google-signup-consent:v1'
const lifetime=10*60*1000
type SavedConsent=SignupConsent & {termsVersion:string;privacyPolicyVersion:string;createdAt:number;email?:string}
export function clearGoogleSignupConsent(){try{sessionStorage.removeItem(key)}catch{/* Requiring consent again remains safe when storage is unavailable. */}}
export function saveGoogleSignupConsent(consent:SignupConsent){
 clearGoogleSignupConsent()
 if(!consent.termsAgreed||!consent.privacyAgreed||!consent.ageConfirmed)return
 try{sessionStorage.setItem(key,JSON.stringify({...consent,termsVersion:SIGNUP_TERMS_VERSION,privacyPolicyVersion:SIGNUP_PRIVACY_VERSION,createdAt:Date.now()}))}catch{/* Fall back to the existing consent dialog. */}
}
export function restoreGoogleSignupConsent(email:string):SignupConsent|null{
 try{
  if(new URLSearchParams(window.location.search).get('google')!=='login'){clearGoogleSignupConsent();return null}
  const raw=sessionStorage.getItem(key)
  if(!raw)return null
  const saved=JSON.parse(raw) as SavedConsent
  if(!saved||saved.termsAgreed!==true||saved.privacyAgreed!==true||saved.ageConfirmed!==true||saved.termsVersion!==SIGNUP_TERMS_VERSION||saved.privacyPolicyVersion!==SIGNUP_PRIVACY_VERSION||!Number.isFinite(saved.createdAt)||Date.now()<saved.createdAt||Date.now()-saved.createdAt>=lifetime||(saved.email!==undefined&&saved.email!==email)){
   clearGoogleSignupConsent();return null
  }
  // Bind the returned consent to this signup candidate, including across a refresh.
  sessionStorage.setItem(key,JSON.stringify({...saved,email}))
  return {termsAgreed:true,privacyAgreed:true,ageConfirmed:true}
 }catch{clearGoogleSignupConsent();return null}
}
