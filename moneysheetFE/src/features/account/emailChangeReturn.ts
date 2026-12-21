const key='moneysheet:email-change-return:v1'
type Draft={userId:string;email:string;createdAt:number}
export function emailChangeReturn():Draft|null{
 try{
  const value:unknown=JSON.parse(sessionStorage.getItem(key)??'null')
  if(!value||typeof value!=='object')return null
  const draft=value as Draft
  if(typeof draft.userId!=='string'||!draft.userId||typeof draft.email!=='string'||draft.email.length>254||!Number.isFinite(draft.createdAt)||Date.now()<draft.createdAt||Date.now()-draft.createdAt>=600000){clearEmailChangeReturn();return null}
  return draft
 }catch{return null}
}
export function saveEmailChangeReturn(userId:string,email:string){
 try{sessionStorage.setItem(key,JSON.stringify({userId,email,createdAt:Date.now()}));return true}catch{return false}
}
export function clearEmailChangeReturn(){try{sessionStorage.removeItem(key)}catch{/* Expiring navigation draft carries no authentication proof. */}}
export function isEmailChangeReturn(){
 return new URLSearchParams(location.search).get('google')==='account'&&emailChangeReturn()!==null
}
