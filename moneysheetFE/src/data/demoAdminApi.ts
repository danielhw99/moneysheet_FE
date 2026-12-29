import {ApiError,createHttpClient,type HttpClient} from '../api/httpClient'
import {accountPolicyId} from './accountPolicyApi'

export type DemoAccount={userId:string;email:string;changesAllowed:boolean;revision:number}
export type DemoTarget={expectedUserId:string;revision:number}
export type DemoUpdate=DemoTarget&{changesAllowed:boolean}
const invalid=()=>new ApiError(0,'PROTOCOL','시연 계정 설정을 확인하지 못했어요.')
const revision=(value:unknown):number=>{
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<1)throw invalid()
 return value
}
export function parseDemoAccount(value:unknown):DemoAccount{
 if(!value||typeof value!=='object'||Array.isArray(value))throw invalid()
 const v=value as Record<string,unknown>,userId=accountPolicyId(v.userId)
 if(typeof v.email!=='string'||!v.email.trim()||v.email.length>254||typeof v.changesAllowed!=='boolean')throw invalid()
 return {userId,email:v.email,changesAllowed:v.changesAllowed,revision:revision(v.revision)}
}
export function createDemoAdminApi(client:HttpClient=createHttpClient()){
 const target=(input:DemoTarget):DemoTarget=>{
  const userId=accountPolicyId(input.expectedUserId),version=revision(input.revision)
  if(version===Number.MAX_SAFE_INTEGER)throw invalid()
  return {expectedUserId:userId,revision:version}
 }
 const result=(value:unknown,input:DemoTarget):DemoAccount=>{
  const account=parseDemoAccount(value)
  if(account.userId!==input.expectedUserId||account.revision!==input.revision+1)throw invalid()
  return account
 }
 return {
  onUnauthorized:client.onUnauthorized,
  async read():Promise<DemoAccount>{return parseDemoAccount(await client.get('/admin/demo-account'))},
  async update(input:DemoUpdate):Promise<DemoAccount>{
   const body=target(input)
   if(typeof input.changesAllowed!=='boolean')throw invalid()
   const account=result(await client.put('/admin/demo-account',{...body,changesAllowed:input.changesAllowed}),body)
   if(account.changesAllowed!==input.changesAllowed)throw invalid()
   return account
  },
  async reset(input:DemoTarget):Promise<DemoAccount>{
   const body=target(input)
   return result(await client.post('/admin/demo-account/reset',body),body)
  },
 }
}
export type DemoAdminApi=ReturnType<typeof createDemoAdminApi>
