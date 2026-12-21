import {useEffect,useRef,useState} from 'react'
import ClearableInput from '../../components/ClearableInput'
import {ApiError} from '../../api/httpClient'
import {authErrorMessage} from './AuthProvider'
import {passwordResetApi,type PasswordResetApi,type PasswordResetSent} from './passwordResetApi'
import './password-reset.css'

export const recoveryNotice='등록된 이메일 계정이라면 인증번호가 발송됩니다. 메일이 오지 않으면 주소와 스팸함을 확인하거나 Google로 로그인해 주세요.'
export default function PasswordResetScreen({email,onEmailChange,onBusyChange,api=passwordResetApi}:{email:string;onEmailChange:(value:string)=>void;onBusyChange?:(value:boolean)=>void;api?:PasswordResetApi}){
 const title=useRef<HTMLHeadingElement>(null),working=useRef(false),mounted=useRef(false)
 const [busy,setBusy]=useState(false),[touched,setTouched]=useState(false),[failure,setFailure]=useState('')
 const [sent,setSent]=useState<PasswordResetSent|null>(null),[retryAt,setRetryAt]=useState(0),[retryEmail,setRetryEmail]=useState(''),[now,setNow]=useState(Date.now)
 const busyCallback=useRef(onBusyChange);busyCallback.current=onBusyChange
 useEffect(()=>{mounted.current=true;title.current?.focus({preventScroll:true});return()=>{mounted.current=false;busyCallback.current?.(false)}},[])
 useEffect(()=>{if(!retryAt)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[retryAt])
 const normalized=email.trim().toLowerCase()
 const error=!normalized?'이메일을 입력해 주세요.':normalized.length>254||!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(normalized)?'올바른 이메일 형식을 입력해 주세요.':''
 const wait=normalized===retryEmail?Math.max(0,Math.ceil((retryAt-now)/1000)):0
 const edit=(value:string)=>{if(working.current)return;setSent(null);setFailure('');setTouched(false);onEmailChange(value)}
 const request=async(event:React.FormEvent)=>{
  event.preventDefault();setTouched(true)
  if(error||working.current||Date.now()<(normalized===retryEmail?retryAt:0))return
  working.current=true;setBusy(true);busyCallback.current?.(true);setFailure('');setSent(null)
  try{
   const value=await api.request(normalized)
   if(!mounted.current)return
   if(Date.now()>=Date.parse(value.expiresAt))throw new ApiError(0,'PROTOCOL','인증 시간이 만료됐어요. 새 인증번호를 요청해 주세요.')
   const time=Date.now();setNow(time);setRetryAt(time+value.resendAfterSeconds*1000);setRetryEmail(normalized);setSent(value);onEmailChange(normalized)
  }catch(error){
   if(!mounted.current)return
   if(error instanceof ApiError&&error.retryAfterSeconds){const time=Date.now();setNow(time);setRetryAt(time+error.retryAfterSeconds*1000);setRetryEmail(normalized)}
   setFailure(authErrorMessage(error))
  }finally{working.current=false;if(mounted.current){setBusy(false);busyCallback.current?.(false)}}
 }
 return <main className="auth-screen password-reset-screen">
  <form className="password-reset-form" noValidate aria-busy={busy} onSubmit={event=>void request(event)}>
   <div className="password-reset-content">
    <h1 ref={title} tabIndex={-1}>비밀번호 찾기</h1>
    <p className="form-help password-reset-description">가입할 때 사용한 이메일을 입력해 주세요.</p>
    <label className="field"><span>이메일 주소</span><ClearableInput name="email" type="email" inputMode="email" autoComplete="email" placeholder="이메일 주소" disabled={busy} value={email} onChange={event=>edit(event.target.value)} onClear={()=>edit('')} clearLabel="이메일 주소 지우기" aria-invalid={touched&&!!error} aria-describedby={touched&&error?'reset-email-error':undefined}/></label>
    {touched&&error&&<p id="reset-email-error" className="field-error">{error}</p>}
    <p className="form-help password-reset-google">Google로 가입했다면 Google로 로그인해 주세요.</p>
    {sent&&<p role="status" className="form-help">{recoveryNotice}</p>}
    {failure&&<p role="alert" className="field-error">{failure}</p>}
   </div>
   <button type="submit" className="primary-button" disabled={!!error||busy||wait>0}>{busy?'요청 중…':wait>0?wait+'초 후 다시 시도':'인증번호 받기'}</button>
  </form>
 </main>
}
