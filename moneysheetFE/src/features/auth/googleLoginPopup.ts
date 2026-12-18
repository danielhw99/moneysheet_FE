import {isGoogleAuthorizationUrl} from './googleApi'

const key='moneysheet:google-popup:v1'
const lifetime=10*60*1000
type Marker={id:string;createdAt:number;returnType?:'login'|'account'}
export type PopupResult='returned'|'cancelled'|'unavailable'
export type GoogleLoginPopup={navigate:(url:string)=>void;result:Promise<PopupResult>;cancel:()=>void}

// The child never consumes /status or initializes AuthProvider on its return.
export function isGooglePopupReturn():boolean{
 try{
  const value=JSON.parse(sessionStorage.getItem(key)??'null') as Marker|null
  if(value&&(!window.opener||window.opener.closed)){sessionStorage.removeItem(key);return false}
  const age=value?Date.now()-value.createdAt:-1
  return !!value&&typeof value.id==='string'&&age>=0&&age<lifetime&&location.pathname==='/'&&new URLSearchParams(location.search).get('google')===(value.returnType??'login')
 }catch{return false}
}

export function openGoogleLoginPopup(returnType:'login'|'account'='login',purpose:'login'|'reauth'='login'):GoogleLoginPopup|null{
 let child:Window|null=null
 try{
  child=window.open('about:blank','_blank','popup,width=480,height=720')
  if(!child)return null
  const marker:Marker={id:crypto.randomUUID(),createdAt:Date.now(),returnType}
  child.sessionStorage.setItem(key,JSON.stringify(marker))
  const action=purpose==='reauth'?'본인 확인':'로그인'
  child.document.title=`Google ${action} 준비 중`
  child.document.body.textContent=`Google ${action} 창을 준비하고 있어요.`
  let done=false,finish!:(value:PopupResult)=>void
  const result=new Promise<PopupResult>(resolve=>{finish=resolve})
  const complete=(value:PopupResult)=>{if(done)return;done=true;window.clearInterval(timer);try{child?.close()}catch{/* The browser may have severed the handle. */}finish(value)}
  const timer=window.setInterval(()=>{
   if(child!.closed||Date.now()-marker.createdAt>=lifetime){complete('unavailable');return}
   try{
    const url=new URL(child!.location.href)
    if(url.origin===location.origin&&url.pathname==='/'&&url.searchParams.get('google')===returnType&&child!.sessionStorage.getItem(key)===JSON.stringify(marker))complete('returned')
   }catch{/* Google is cross-origin until the server callback returns. */}
  },400)
  return {result,cancel:()=>complete('cancelled'),navigate:url=>{
   if(!isGoogleAuthorizationUrl(url))throw new Error('Unexpected Google authorization URL')
   if(!done)child!.location.replace(url)
  }}
 }catch{try{child?.close()}catch{/* No usable window. */}return null}
}
