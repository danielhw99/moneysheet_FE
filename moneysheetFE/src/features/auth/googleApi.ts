import {clearEmailChangeReturn} from '../account/emailChangeReturn'
import { ApiError, httpClient, type HttpClient } from '../../api/httpClient'
export type GoogleStatus = {resultId?:string|null;identityEnabled?:boolean;enabled:boolean;status:'idle'|'signup_required'|'link_required'|'reauthenticated'|'email_change_verified'|'error';email:string|null;emailVerificationRequired:boolean;name?:string|null;hasPhoto?:boolean;photoDataUrl?:string|null}
export type AuthenticationMethods = {userId?:string;passwordEnabled:boolean;googleLinked:boolean;googleEmail:string|null}
export type GoogleSignup = {resultId?:string;nickname:string;termsAgreed:boolean;termsVersion:string;privacyAgreed:boolean;privacyPolicyVersion:string;ageConfirmed:boolean;verificationToken?:string;useGooglePhoto?:boolean}
export const GOOGLE_AUTHORIZATION_URL='/api/v1/auth/google/authorization/google'
export function isGoogleAuthorizationUrl(value:unknown):value is string {
 return typeof value==='string'&&(value===GOOGLE_AUTHORIZATION_URL||new RegExp('^'+GOOGLE_AUTHORIZATION_URL+'\\?attempt=[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$','i').test(value)&&!value.endsWith('\n'))
}
const invalid=()=>new ApiError(0,'PROTOCOL','Google 로그인 응답을 확인하지 못했어요.')
export function createGoogleApi(client:HttpClient=httpClient){
 return {
  async status():Promise<GoogleStatus>{
   const value=await client.get<GoogleStatus>('/auth/google/status',{notifyUnauthorized:false})
   if(!value||typeof value.enabled!=='boolean'||!['idle','signup_required','link_required','reauthenticated','email_change_verified','error'].includes(value.status)||!(value.email===null||typeof value.email==='string')||typeof value.emailVerificationRequired!=='boolean')throw invalid()
   if(value.resultId!==undefined&&value.resultId!==null&&(typeof value.resultId!=='string'||value.resultId.length!==36||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value.resultId)))throw invalid()
   if(value.identityEnabled!==undefined&&typeof value.identityEnabled!=='boolean')throw invalid()
   if(value.status==='signup_required'&&!value.email)throw invalid()
   if(value.name!==undefined&&value.name!==null&&(typeof value.name!=='string'||value.name.length>50))throw invalid()
   if(value.hasPhoto!==undefined&&typeof value.hasPhoto!=='boolean')throw invalid()
   if(value.photoDataUrl!==undefined&&value.photoDataUrl!==null&&(typeof value.photoDataUrl!=='string'||value.photoDataUrl.length>700000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value.photoDataUrl)))throw invalid()
   if((value.hasPhoto===true)!==(typeof value.photoDataUrl==='string')||(value.photoDataUrl&&value.status!=='signup_required'))throw invalid()
   return value
  },
  async session(){try{await client.get('/me',{notifyUnauthorized:false});return true}catch(error){if(error instanceof ApiError&&error.status===401)return false;throw error}},
  async start(input:{purpose:'login'|'link'|'reauth'|'email_change';rememberMe?:boolean;currentPassword?:string;loginHint?:string}){
   const value=await client.post<{authorizationUrl:string}>('/auth/google/start',{...input,rememberMe:input.rememberMe??false})
   if(input.purpose!=='email_change')clearEmailChangeReturn()
   if(!isGoogleAuthorizationUrl(value?.authorizationUrl))throw invalid()
   return value.authorizationUrl
  },
  async signup(input:GoogleSignup){await client.post('/auth/google/signup',input);client.invalidateCsrf()},
  async cancel(){await client.post('/auth/google/cancel');client.invalidateCsrf()},
  async methods():Promise<AuthenticationMethods>{const value=await client.get<AuthenticationMethods>('/me/authentication-methods');if(value?.userId!==undefined&&(typeof value.userId!=='string'||!value.userId||value.userId.length>128))throw invalid();if(!value||typeof value.passwordEnabled!=='boolean'||typeof value.googleLinked!=='boolean'||!(value.googleEmail===null||typeof value.googleEmail==='string'))throw invalid();return value},
  async unlink(currentPassword:string){await client.post('/me/google-account/unlink',{currentPassword});client.invalidateCsrf()},
  async deleteAccount(){await client.post('/me/google-deletion',undefined,{notifyUnauthorized:false});client.invalidateCsrf()},
 }
}
export type GoogleApi=Omit<ReturnType<typeof createGoogleApi>,'session'> & {session?:()=>Promise<boolean>}
export const googleApi=createGoogleApi()
