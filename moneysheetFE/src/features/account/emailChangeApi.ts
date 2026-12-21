import {ApiError,httpClient,type HttpClient} from '../../api/httpClient'

export type EmailChangeRequest={newEmail:string;currentPassword?:string}
export type EmailChangeSent={challengeId:string;expiresAt:string;resendAfterSeconds:number}
export type EmailChangeConfirmation={challengeId:string;code:string}
export type EmailChangeVerified={verificationToken:string;expiresAt:string}
export type EmailChangeInput={newEmail:string;verificationToken:string}

export class EmailChangeNotSentError extends Error{
 constructor(public readonly originalError:unknown){super('Email change request was not sent');this.name='EmailChangeNotSentError'}
}
const invalid=(message:string)=>new ApiError(0,'PROTOCOL',message)
const object=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value)
const instant=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value)&&Number.isFinite(Date.parse(value))
const uuid=(value:unknown):value is string=>typeof value==='string'&&value.length===36&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)

export function createEmailChangeApi(client:HttpClient=httpClient){
 return {
  async request(input:EmailChangeRequest):Promise<EmailChangeSent>{
   const value=await client.post<unknown>('/me/email-change/challenges',input)
   if(!object(value)||!uuid(value.challengeId)||!instant(value.expiresAt)||typeof value.resendAfterSeconds!=='number'||!Number.isSafeInteger(value.resendAfterSeconds)||value.resendAfterSeconds<1||value.resendAfterSeconds>3600)throw invalid('인증번호 발송 응답을 확인하지 못했어요.')
   return {challengeId:value.challengeId,expiresAt:value.expiresAt,resendAfterSeconds:value.resendAfterSeconds}
  },
  async confirm(input:EmailChangeConfirmation):Promise<EmailChangeVerified>{
   const value=await client.post<unknown>('/me/email-change/confirmations',input)
   if(!object(value)||typeof value.verificationToken!=='string'||value.verificationToken.length!==43||!/^[A-Za-z0-9_-]{43}$/.test(value.verificationToken)||!instant(value.expiresAt))throw invalid('이메일 인증 응답을 확인하지 못했어요.')
   return {verificationToken:value.verificationToken,expiresAt:value.expiresAt}
  },
  async change(input:EmailChangeInput):Promise<void>{
   try{await client.csrf()}catch(error){throw new EmailChangeNotSentError(error)}
   const value=await client.put<unknown>('/me/email',input,{notifyUnauthorized:false})
   if(value!==undefined)throw invalid('이메일 변경 응답을 확인하지 못했어요.')
   client.invalidateCsrf()
  },
 }
}
export type EmailChangeApi=ReturnType<typeof createEmailChangeApi>
export const emailChangeApi=createEmailChangeApi()
