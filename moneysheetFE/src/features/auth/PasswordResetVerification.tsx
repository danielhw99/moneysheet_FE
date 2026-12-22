import {useEffect,useRef,useState} from 'react'
import ClearableInput from '../../components/ClearableInput'
import {ApiError} from '../../api/httpClient'
import {authErrorMessage} from './AuthProvider'
import type {PasswordResetApi,PasswordResetSent,PasswordResetVerified} from './passwordResetApi'

export const recoveryNotice='등록된 이메일 계정이라면 인증번호가 발송됩니다. 메일이 오지 않으면 주소와 스팸함을 확인하거나 Google로 로그인해 주세요.'
export default function PasswordResetVerification({email,sent,retryAt,pending,api,onBusyChange,onBack,onResend,onVerified}:{email:string;sent:PasswordResetSent;retryAt:number;pending:boolean;api:PasswordResetApi;onBusyChange:(value:boolean)=>void;onBack:()=>void;onResend:()=>void;onVerified:(value:PasswordResetVerified)=>void}){
 const [code,setCode]=useState(''),[failure,setFailure]=useState(''),[busy,setBusy]=useState(false),[now,setNow]=useState(Date.now),[blockedUntil,setBlockedUntil]=useState(0)
 const title=useRef<HTMLHeadingElement>(null),working=useRef(false),mounted=useRef(false)
 const callbacks=useRef({onBusyChange});callbacks.current={onBusyChange}
 useEffect(()=>{mounted.current=true;title.current?.focus({preventScroll:true});const timer=setInterval(()=>setNow(Date.now()),1000);return()=>{mounted.current=false;clearInterval(timer);if(working.current)callbacks.current.onBusyChange(false)}},[])
 const expiresAt=Date.parse(sent.expiresAt),remaining=Math.max(0,Math.ceil((expiresAt-now)/1000)),retry=Math.max(0,Math.ceil((retryAt-now)/1000)),blocked=Math.max(0,Math.ceil((blockedUntil-now)/1000))
 const disabled=busy||pending
 const confirm=async(event:React.FormEvent)=>{
  event.preventDefault()
  if(working.current||pending||Date.now()>=expiresAt||Date.now()<blockedUntil||!/^\d{6}$/.test(code))return
  working.current=true;setBusy(true);onBusyChange(true);setFailure('')
  try{
   const value=await api.confirm({email,challengeId:sent.challengeId,code})
   if(!mounted.current)return
   if(Date.now()>=Date.parse(value.expiresAt)){setNow(Date.now());setFailure('인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.');return}
   onVerified(value)
  }catch(error){
   if(!mounted.current)return
   if(error instanceof ApiError&&error.retryAfterSeconds){setNow(Date.now());setBlockedUntil(Date.now()+error.retryAfterSeconds*1000)}
   setFailure(error instanceof ApiError&&error.code==='VALIDATION'?'인증번호가 올바르지 않거나 만료됐어요. 새 번호를 받거나 다시 확인해 주세요.':authErrorMessage(error))
  }finally{working.current=false;if(mounted.current){setBusy(false);onBusyChange(false)}}
 }
 return <main className="auth-screen password-reset-screen">
  <form className="password-reset-form" noValidate aria-busy={disabled} onSubmit={event=>void confirm(event)}>
   <div className="password-reset-content">
    <h1 ref={title} tabIndex={-1}>이메일을 확인해 주세요.</h1>
    <p className="form-help password-reset-description">{email}</p>
    <p role="status" className="form-help">{recoveryNotice}</p>
    <label className="field"><span>인증번호</span><ClearableInput type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="6자리 인증번호" value={code} disabled={disabled||remaining===0} onChange={event=>{setCode(event.target.value);setFailure('')}} onClear={()=>{setCode('');setFailure('')}} clearLabel="인증번호 지우기" aria-describedby="reset-code-expiry"/></label>
    <p id="reset-code-expiry" className="form-help">{remaining>0?'남은 시간 '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0'):'인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.'}</p>
    {failure&&<p role="alert" className="field-error">{failure}</p>}
    <div className="password-reset-resend">
     <button type="button" className="text-button" disabled={disabled||retry>0} onClick={()=>{if(!working.current&&!pending&&Date.now()>=retryAt)onResend()}}>{retry>0?retry+'초 후 다시 받기':'인증번호 다시 받기'}</button>
     <button type="button" className="text-button" disabled={disabled} onClick={()=>{if(!working.current&&!pending)onBack()}}>이메일 주소 수정</button>
    </div>
   </div>
   <button type="submit" className="primary-button" disabled={disabled||remaining===0||blocked>0||!/^\d{6}$/.test(code)}>{disabled?'확인 중…':blocked>0?blocked+'초 후 다시 시도':'인증번호 확인'}</button>
  </form>
 </main>
}
