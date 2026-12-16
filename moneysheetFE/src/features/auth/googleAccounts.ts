export type SavedAccount = {id:string; nickname:string; email:string}
const key='moneysheet:google-accounts:v1',revisionKey=key+':revision',removedKey=key+':removed'
let revision=''
const removed=new Set<string>()
export function accountListRevision(){
 try{return revision+':'+(localStorage.getItem(revisionKey)??'')}catch{return revision}
}
function removedAccounts():Set<string>{
 const result=new Set(removed)
 for(const name of ['localStorage','sessionStorage'] as const)try{
  const storage=window[name]
  const value:unknown=JSON.parse(storage.getItem(removedKey)??'[]')
  if(Array.isArray(value))for(const id of value)if(typeof id==='string')result.add(id)
 }catch{/* The in-memory removal still protects this tab. */}
 return result
}
export function readAccounts():SavedAccount[]{
 try{
  const values:unknown=JSON.parse(localStorage.getItem(key)??'[]')
  if(!Array.isArray(values))return []
  const blocked=removedAccounts()
  const accounts=values.filter(item=>item&&typeof item.id==='string'&&item.id.length>0&&item.id.length<=128&&typeof item.nickname==='string'&&Array.from(item.nickname).length<=50&&typeof item.email==='string'&&item.email.length<=254&&/^[^@\s]+@[^@\s]+$/.test(item.email)&&!blocked.has(item.id)).slice(0,5)
  // Retry cleanup on the next opening when a previous write was unavailable.
  if(values.some(item=>item&&blocked.has(item.id)))write(accounts)
  return accounts
 }catch{return []}
}
function write(accounts:SavedAccount[]){
 try{if(accounts.length)localStorage.setItem(key,JSON.stringify(accounts));else localStorage.removeItem(key);return true}catch{return false}
}
export function saveAccount({id,nickname,email}:SavedAccount,expectedRevision=accountListRevision()){
 if(expectedRevision!==accountListRevision())return false
 const accounts=[{id,nickname,email},...readAccounts().filter(item=>item.id!==id&&item.email!==email)].slice(0,5)
 if(expectedRevision!==accountListRevision())return false
 if(!write(accounts))return false
 const blocked=removedAccounts();blocked.delete(id);removed.delete(id)
 try{localStorage.setItem(removedKey,JSON.stringify([...blocked]));sessionStorage.setItem(removedKey,JSON.stringify([...blocked]));return true}catch{return false}
}
export function forgetAccount(id:string){
 revision=crypto.randomUUID()
 const blocked=removedAccounts();blocked.add(id);removed.add(id)
 let persisted=true
 try{localStorage.setItem(revisionKey,revision);localStorage.setItem(removedKey,JSON.stringify([...blocked]))}catch{persisted=false}
 try{sessionStorage.setItem(removedKey,JSON.stringify([...blocked]))}catch{/* In-memory removal remains active. */}
 const deleted=write(readAccounts().filter(item=>item.id!==id))
 return persisted&&deleted
}
