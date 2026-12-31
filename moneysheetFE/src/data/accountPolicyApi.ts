import {ApiError,httpClient,type HttpClient} from '../api/httpClient'

export type AccountPolicy={userId:string;changesAllowed:boolean;reason:'DEMO_ACCOUNT_PROTECTED'|null}
const invalid=()=>new ApiError(0,'PROTOCOL','계정 변경 정책을 확인하지 못했어요.')
export const accountPolicyId=(value:unknown):string=>{
 if(typeof value!=='string'||value!==value.trim()||!/^[1-9][0-9]{0,18}$/.test(value)||BigInt(value)>9223372036854775807n)throw invalid()
 return value
}
export function parseAccountPolicy(value:unknown):AccountPolicy{
 if(!value||typeof value!=='object'||Array.isArray(value))throw invalid()
 const v=value as Record<string,unknown>
 const userId=accountPolicyId(v.userId)
 if(typeof v.changesAllowed!=='boolean'||(v.changesAllowed?v.reason!==null:v.reason!=='DEMO_ACCOUNT_PROTECTED'))throw invalid()
 return {userId,changesAllowed:v.changesAllowed,reason:v.reason as AccountPolicy['reason']}
}
export function createAccountPolicyApi(client:HttpClient=httpClient){
 return {
  async read(expectedUserId:string):Promise<AccountPolicy>{
   const owner=accountPolicyId(expectedUserId)
   const policy=parseAccountPolicy(await client.get('/me/account-policy',{notifyUnauthorized:false}))
   if(policy.userId!==owner)throw new ApiError(0,'SESSION_CHANGED','로그인 계정이 변경됐어요. 다시 확인해 주세요.')
   return policy
  },
 }
}
export type AccountPolicyApi=ReturnType<typeof createAccountPolicyApi>
