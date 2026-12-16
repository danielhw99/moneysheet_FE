import {ApiError,httpClient,type HttpClient} from '../../api/httpClient'
export type IdentityStart={clientId:string;attemptId:string;nonce:string}
export function createGoogleIdentityApi(client:HttpClient=httpClient){return {
 async start(rememberMe:boolean){const value=await client.post<IdentityStart>('/auth/google/identity/start',{rememberMe});if(!value||typeof value.clientId!=='string'||!/^[-\w.]+\.apps\.googleusercontent\.com$/.test(value.clientId)||typeof value.attemptId!=='string'||!/^[a-f0-9-]{36}$/.test(value.attemptId)||typeof value.nonce!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(value.nonce))throw new ApiError(0,'PROTOCOL','Google 인증 시작 정보를 확인하지 못했어요.');return value},
 async credential(attemptId:string,credential:string){if(!credential||credential.length>16384)throw new ApiError(0,'PROTOCOL','Google 인증 응답을 확인하지 못했어요.');await client.post('/auth/google/identity/credential',{attemptId,credential},{notifyUnauthorized:false});client.invalidateCsrf()},
 async cancel(attemptId:string){await client.post('/auth/google/identity/cancel',{attemptId},{notifyUnauthorized:false})},
}}
export const googleIdentityApi=createGoogleIdentityApi()
export type GoogleIdentityApi=ReturnType<typeof createGoogleIdentityApi>
type Moment={isSkippedMoment:()=>boolean;isDismissedMoment:()=>boolean}
type IdentityClient={initialize:(value:Record<string,unknown>)=>void;renderButton:(parent:HTMLElement,value:Record<string,unknown>)=>void;prompt:(listener:(value:Moment)=>void)=>void;cancel:()=>void;disableAutoSelect?:()=>void}
declare global {interface Window{google?:{accounts:{id:IdentityClient}}}}
const sdkUrl='https://accounts.google.com/gsi/client'
let loading:Promise<IdentityClient>|undefined
export function loadGoogleIdentity():Promise<IdentityClient>{
 if(window.google?.accounts.id)return Promise.resolve(window.google.accounts.id)
 if(loading)return loading
 loading=new Promise<IdentityClient>((resolve,reject)=>{
  const script=document.createElement('script');script.src=sdkUrl;script.async=true;script.referrerPolicy='strict-origin-when-cross-origin'
  const finish=(error?:Error)=>{clearTimeout(timeout);script.onload=null;script.onerror=null;if(error){script.remove();reject(error)}else if(window.google?.accounts.id)resolve(window.google.accounts.id);else{script.remove();reject(new Error('Google SDK unavailable'))}}
  const timeout=window.setTimeout(()=>finish(new Error('Google SDK timeout')),10000)
  script.onload=()=>finish();script.onerror=()=>finish(new Error('Google SDK blocked'));document.head.append(script)
 }).catch(error=>{loading=undefined;throw error})
 return loading
}
let owner:symbol|undefined
export async function showGoogleIdentity(start:IdentityStart,promptHost:HTMLElement,buttonHost:HTMLElement,credential:(value:string)=>void,skipped:()=>void,isCurrent:()=>boolean=()=>true,loginHint?:string){
 const sdk=await loadGoogleIdentity();if(!isCurrent())return ()=>{}
 const ticket=Symbol();owner=ticket
 try{
 sdk.initialize({...(loginHint?{login_hint:loginHint}:{}),client_id:start.clientId,nonce:start.nonce,auto_select:false,button_auto_select:false,use_fedcm_for_button:true,context:'signin',prompt_parent_id:promptHost.id,callback:(response:{credential?:unknown})=>{if(owner===ticket&&typeof response.credential==='string')credential(response.credential)}})
 sdk.renderButton(buttonHost,{type:'standard',theme:'outline',size:'large',shape:'pill',text:'continue_with',locale:'ko',width:Math.min(360,buttonHost.clientWidth||280)})
 sdk.prompt(moment=>{if(owner===ticket&&(moment.isSkippedMoment()||moment.isDismissedMoment()))skipped()})
 return ()=>{if(owner===ticket){owner=undefined;sdk.cancel()}}
 }catch(error){if(owner===ticket){owner=undefined;sdk.cancel()}throw error}
}

export function disableGoogleIdentityAutoSelect(){try{window.google?.accounts.id.disableAutoSelect?.()}catch{/* Local authentication must end even when the optional SDK fails. */}}
