import {useEffect,useRef,useState,type ReactNode} from 'react'
import Header from '../../components/Header'
import ClearableInput from '../../components/ClearableInput'
import {ApiError} from '../../api/httpClient'
import {authErrorMessage,useAuth} from '../auth/AuthProvider'
import type {EmailChangeApi,EmailChangeSent,EmailChangeVerified} from './emailChangeApi'

export default function EmailChangeVerification({email,sent,retryAt,api,onBack,onVerified,accountMenu,disabled=false,policyNotice}:{email:string;sent:EmailChangeSent;retryAt:number;api:EmailChangeApi;onBack:()=>void;onVerified:(value:EmailChangeVerified)=>void;accountMenu?:ReactNode;disabled?:boolean;policyNotice?:ReactNode}){
 const auth=useAuth()
 const [code,setCode]=useState('')
 const [failure,setFailure]=useState('')
 const [busy,setBusy]=useState(false)
 const [now,setNow]=useState(Date.now)
 const [blockedUntil,setBlockedUntil]=useState(0)
 const working=useRef(false),mounted=useRef(false),title=useRef<HTMLHeadingElement>(null)
 const latest=useRef(auth);latest.current=auth
 const owner=useRef(auth.sessionKey)
 const expires=Date.parse(sent.expiresAt)
 const remaining=Math.max(0,Math.ceil((expires-now)/1000))
 const retry=Math.max(0,Math.ceil((retryAt-now)/1000))
 const blocked=Math.max(0,Math.ceil((blockedUntil-now)/1000))
 const active=!!auth.profile&&owner.current===auth.sessionKey&&!auth.busy&&!disabled
 useEffect(()=>{
  mounted.current=true;title.current?.focus({preventScroll:true})
  const timer=setInterval(()=>setNow(Date.now()),1000)
  return()=>{mounted.current=false;clearInterval(timer)}
 },[])
 const back=()=>{if(!working.current)onBack()}
 const confirm=async(event:React.FormEvent)=>{
  event.preventDefault()
  if(working.current||!active||!/^\d{6}$/.test(code)||Date.now()>=expires||Date.now()<blockedUntil)return
  working.current=true;setBusy(true);setFailure('')
  const session=auth.sessionKey
  const current=()=>mounted.current&&latest.current.sessionKey===session
  try{
   const value=await api.confirm({challengeId:sent.challengeId,code})
   if(current()){
    if(Date.now()>=Date.parse(value.expiresAt)){setNow(Date.now());setFailure('인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.')}
    else onVerified(value)
   }
  }catch(error){
   if(current()){
    setFailure(error instanceof ApiError&&error.code==='VALIDATION'?'인증번호가 올바르지 않거나 만료됐어요. 다시 확인하거나 새 번호를 받아 주세요.':authErrorMessage(error))
    if(error instanceof ApiError&&error.retryAfterSeconds){const time=Date.now();setNow(time);setBlockedUntil(time+error.retryAfterSeconds*1000)}
   }
  }finally{working.current=false;if(current())setBusy(false)}
 }
 return <main className="detail-shell settings-screen email-change-screen">
  <Header title="이메일 주소 변경" onBack={back} right={accountMenu}/>
  <form autoComplete="off" className="email-change-content" onSubmit={confirm} noValidate aria-busy={busy}>
   {policyNotice}
   <h1 ref={title} tabIndex={-1}>인증번호를 보냈어요.</h1>
   <p className="form-help">{email}</p>
   <label className="field"><span>인증번호</span><ClearableInput type="text" inputMode="numeric" autoComplete="off" placeholder="6자리 인증번호" value={code} disabled={busy||!active||remaining===0} onChange={event=>{setCode(event.target.value);setFailure('')}} onClear={()=>{setCode('');setFailure('')}} clearLabel="인증번호 지우기" aria-describedby="email-code-expiry"/></label>
   <p id="email-code-expiry" className="form-help">{remaining>0?'남은 시간 '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0'):'인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.'}</p>
   {failure&&<p role="alert" className="field-error">{failure}</p>}
   <div className="email-change-resend">
    <button type="button" className="secondary-button" disabled={busy||!active||retry>0} onClick={back}>{retry>0?retry+'초 후 다시 받기':'인증번호 다시 받기'}</button>
    <p className="form-help">재전송하려면 본인 확인을 다시 진행해 주세요.</p>
    <button type="button" className="email-change-edit" disabled={busy||!active} onClick={back}>이메일 주소 수정</button>
   </div>
   <div className="email-change-actions"><button type="submit" className="primary-button" disabled={busy||!active||remaining===0||blocked>0||!/^\d{6}$/.test(code)}>{busy?'확인 중…':blocked>0?blocked+'초 후 다시 시도':'인증번호 확인'}</button></div>
  </form>
 </main>
}
