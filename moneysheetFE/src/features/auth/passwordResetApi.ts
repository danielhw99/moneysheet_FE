import {ApiError,httpClient,type HttpClient} from '../../api/httpClient'

export type PasswordResetSent={challengeId:string;expiresAt:string;resendAfterSeconds:number}
export type PasswordResetVerified={verificationToken:string;expiresAt:string}
export type PasswordResetConfirmation={email:string;challengeId:string;code:string}
export type PasswordResetCompletion={email:string;verificationToken:string;newPassword:string}
export class PasswordResetNotSentError extends Error{
 constructor(public readonly originalError:unknown){super('Password reset request was not sent');this.name='PasswordResetNotSentError'}
}
const invalid=()=>new ApiError(0,'PROTOCOL','서버 응답을 확인하지 못했어요. 다시 시도해 주세요.')
const object=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value)
const instant=(value:unknown):value is string=>{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value)||!Number.isFinite(Date.parse(value)))return false
 return new Date(value).toISOString().slice(0,19)===value.slice(0,19)
}
const uuid=(value:unknown):value is string=>typeof value==='string'&&value.length===36&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)
export function createPasswordResetApi(client:HttpClient=httpClient){
 return {
  async request(email:string):Promise<PasswordResetSent>{
   const value=await client.post<unknown>('/auth/password-resets',{email},{notifyUnauthorized:false})
   if(!object(value)||!uuid(value.challengeId)||!instant(value.expiresAt)||typeof value.resendAfterSeconds!=='number'||!Number.isSafeInteger(value.resendAfterSeconds)||value.resendAfterSeconds<1||value.resendAfterSeconds>3600)throw invalid()
   return {challengeId:value.challengeId,expiresAt:value.expiresAt,resendAfterSeconds:value.resendAfterSeconds}
  },
  async confirm(input:PasswordResetConfirmation):Promise<PasswordResetVerified>{
   const value=await client.post<unknown>('/auth/password-resets/confirmations',input,{notifyUnauthorized:false})
   if(!object(value)||typeof value.verificationToken!=='string'||value.verificationToken.length!==43||!/^[A-Za-z0-9_-]{43}$/.test(value.verificationToken)||!instant(value.expiresAt))throw invalid()
   return {verificationToken:value.verificationToken,expiresAt:value.expiresAt}
  },
  async complete(input:PasswordResetCompletion):Promise<void>{
   try{await client.csrf()}catch(error){throw new PasswordResetNotSentError(error)}
   const value=await client.post<unknown>('/auth/password-resets/completion',input,{notifyUnauthorized:false})
   if(value!==undefined)throw invalid()
   client.invalidateCsrf()
  },
 }
}
export type PasswordResetApi=ReturnType<typeof createPasswordResetApi>
export const passwordResetApi=createPasswordResetApi()
