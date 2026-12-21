import {googlePopupCompleted} from '../auth/googlePopupCompleted'
import {useGoogleRedirect} from '../auth/googleAuthEnvironment'
import {useEffect,useRef,useState} from 'react'
import {ApiError} from '../../api/httpClient'
import type {GoogleApi} from '../auth/googleApi'
import {authErrorMessage} from '../auth/AuthProvider'
import GoogleAuthDialog,{type GoogleAuthDialogState,type GoogleVerificationAccount} from '../auth/GoogleAuthDialog'
import {openGoogleLoginPopup,type GoogleLoginPopup} from '../auth/googleLoginPopup'

type Input={purpose:'link'|'reauth'|'email_change';currentPassword?:string}
export function useGoogleAccountPopup(api:GoogleApi,complete:(purpose:Input['purpose'])=>Promise<void>,navigate?:((url:string)=>void),sessionKey='',userId?:string,account?:GoogleVerificationAccount){
 const session=useRef(sessionKey);session.current=sessionKey
 const [state,setState]=useState<GoogleAuthDialogState|null>(null),[starting,setStarting]=useState(false),[failure,setFailure]=useState('')
 const child=useRef<GoogleLoginPopup|null>(null),url=useRef<string|null>(null),last=useRef<Input|null>(null),working=useRef(false),active=useRef(true)
 useEffect(()=>{active.current=true;return()=>{active.current=false;child.current?.cancel();last.current=null}},[])
 const authorize=async(input:Input,confirmed=false)=>{
  if(working.current)return
  if(input.purpose!=='link'&&account&&!confirmed){last.current=input;url.current=null;setFailure('');setState('ready');return}
  const owner=sessionKey
  const current=()=>active.current&&session.current===owner
  working.current=true;last.current=input;setFailure('');setStarting(true)
  const redirect=useGoogleRedirect()||(input.purpose!=='link'&&!!account)
  const popup=navigate||redirect?null:openGoogleLoginPopup('account',input.purpose!=='link'?'reauth':'login');child.current=popup;url.current=null
  if(!navigate&&!redirect)setState(popup?'waiting':'blocked')
  try{
   const destination=await api.start(input)
   if(!current()){popup?.cancel();return}
   url.current=destination;setStarting(false)
   if(navigate){navigate(destination);return}
   if(redirect){window.location.assign(destination);return}
   if(!popup)return
   popup.navigate(destination)
   const result=await popup.result;child.current=null
   if(!current())return
   if(result==='returned'||(result==='unavailable'&&await googlePopupCompleted(api,input.purpose,userId))){
    const status=await api.status()
    if(status.status==='error'||(input.purpose==='reauth'&&status.status!=='reauthenticated')||(input.purpose==='email_change'&&status.status!=='email_change_verified'))throw new ApiError(401,'UNAUTHENTICATED','Google 계정을 확인하지 못했어요.')
    if(!current())return
    await complete(input.purpose);if(active.current){setState(null);url.current=null;last.current=null}
   }else{
    if(!current())return
    await api.cancel();if(active.current){url.current=null;setState(result==='unavailable'?'blocked':null);if(result==='cancelled')last.current=null}
   }
  }catch(error){popup?.cancel();child.current=null;if(active.current){setState('error');setFailure(authErrorMessage(error))}}
  finally{working.current=false;if(active.current)setStarting(false)}
 }
 const continueHere=async()=>{
  if(working.current||!last.current)return
  if(state==='ready'){await authorize(last.current,true);return}
  working.current=true;setStarting(true);setFailure('')
  try{
   const destination=url.current??await api.start(last.current)
   if(active.current){url.current=destination;window.location.assign(destination)}
  }catch(error){if(active.current){setState('error');setFailure(authErrorMessage(error))}}
  finally{working.current=false;if(active.current)setStarting(false)}
 }
 const cancel=async()=>{
  if(starting||working.current&&!child.current)return
  if(state==='ready'){setState(null);setFailure('');last.current=null;url.current=null;return}
  if(child.current){child.current.cancel();return}
  working.current=true;setStarting(true)
  try{await api.cancel();if(active.current){setState(null);setFailure('');url.current=null;last.current=null}}
  catch(error){if(active.current){setState('error');setFailure(authErrorMessage(error))}}
  finally{working.current=false;if(active.current)setStarting(false)}
 }
 return {authorize,busy:starting||state!==null,failure,dialog:state&&<GoogleAuthDialog account={account} purpose={last.current?.purpose!=='link'?'reauth':'login'} state={state} disabled={starting} onCancel={()=>void cancel()} onContinue={()=>void continueHere()} onRetry={()=>{if(last.current)void authorize(last.current,true)}}/>}
}
