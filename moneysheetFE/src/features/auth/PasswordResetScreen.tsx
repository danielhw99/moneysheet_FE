import {useCallback,useEffect,useRef,useState} from 'react'
import ClearableInput from '../../components/ClearableInput'
import {ApiError} from '../../api/httpClient'
import {authErrorMessage} from './AuthProvider'
import {passwordResetApi,PasswordResetNotSentError,type PasswordResetApi,type PasswordResetSent,type PasswordResetVerified} from './passwordResetApi'
import PasswordResetVerification from './PasswordResetVerification'
import PasswordResetNewPassword from './PasswordResetNewPassword'
import './password-reset.css'

export default function PasswordResetScreen({email,onEmailChange,onBusyChange,registerBack,onLogin,api=passwordResetApi}:{email:string;onEmailChange:(value:string)=>void;onBusyChange?:(value:boolean)=>void;registerBack?:(action:(()=>boolean)|null)=>void;onLogin?:()=>void;api?:PasswordResetApi}){
 const title=useRef<HTMLHeadingElement>(null),working=useRef(false),mounted=useRef(false)
 const [submitAfter,setSubmitAfter]=useState(0)
 const [completion,setCompletion]=useState<'done'|'uncertain'|null>(null)
 const resultTitle=useRef<HTMLHeadingElement>(null)
 const [verified,setVerified]=useState<PasswordResetVerified|null>(null)
 const [busy,setBusy]=useState(false),[touched,setTouched]=useState(false),[failure,setFailure]=useState('')
 const [sent,setSent]=useState<PasswordResetSent|null>(null),[retryAt,setRetryAt]=useState(0),[retryEmail,setRetryEmail]=useState(''),[now,setNow]=useState(Date.now)
 const busyCallback=useRef(onBusyChange);busyCallback.current=onBusyChange
 useEffect(()=>{mounted.current=true;title.current?.focus({preventScroll:true});return()=>{mounted.current=false;busyCallback.current?.(false)}},[])
 useEffect(()=>{if(!retryAt)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[retryAt])
 const reportBusy=useCallback((value:boolean)=>{working.current=value;setBusy(value);busyCallback.current?.(value)},[])
 useEffect(()=>{
  registerBack?.(()=>{if(working.current)return true;if(completion){onLogin?.();return true}if(verified){setVerified(null);return true}if(sent){setSent(null);return true}return false})
  return()=>registerBack?.(null)
 },[registerBack,sent,verified,completion,onLogin])
 useEffect(()=>{
  if(!busy&&verified&&Date.parse(verified.expiresAt)<=now){setVerified(null);setSent(null);setFailure('인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.')}
 },[now,verified,busy])
 useEffect(()=>{title.current?.focus({preventScroll:true})},[sent,verified])
 useEffect(()=>{if(completion)resultTitle.current?.focus({preventScroll:true})},[completion])
 const normalized=email.trim().toLowerCase()
 const error=!normalized?'이메일을 입력해 주세요.':normalized.length>254||!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(normalized)?'올바른 이메일 형식을 입력해 주세요.':''
 const wait=normalized===retryEmail?Math.max(0,Math.ceil((retryAt-now)/1000)):0
 const edit=(value:string)=>{if(working.current)return;setSent(null);setFailure('');setTouched(false);onEmailChange(value)}
 const request=async()=>{
  setTouched(true)
  if(error||working.current||Date.now()<(normalized===retryEmail?retryAt:0))return
  reportBusy(true);setFailure('');setVerified(null)
  try{
   const value=await api.request(normalized)
   if(!mounted.current)return
   if(Date.now()>=Date.parse(value.expiresAt))throw new ApiError(0,'PROTOCOL','인증 시간이 만료됐어요. 새 인증번호를 요청해 주세요.')
   const time=Date.now();setNow(time);setRetryAt(time+value.resendAfterSeconds*1000);setRetryEmail(normalized);setSent(value);onEmailChange(normalized)
  }catch(error){
   if(!mounted.current)return
   if(!(sent&&error instanceof ApiError&&error.status===429))setSent(null)
   if(error instanceof ApiError&&error.retryAfterSeconds){const time=Date.now();setNow(time);setRetryAt(time+error.retryAfterSeconds*1000);setRetryEmail(normalized)}
   setFailure(authErrorMessage(error))
  }finally{if(mounted.current)reportBusy(false)}
 }
 const complete=async(newPassword:string)=>{
  if(working.current||!verified||Date.now()<submitAfter)return
  if(Date.now()>=Date.parse(verified.expiresAt)){setVerified(null);setSent(null);setFailure('인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.');return}
  reportBusy(true);setFailure('')
  try{
   await api.complete({email:normalized,verificationToken:verified.verificationToken,newPassword})
   if(!mounted.current)return
   setVerified(null);setSent(null);setCompletion('done')
  }catch(error){
   if(!mounted.current)return
   if(error instanceof PasswordResetNotSentError)setFailure(authErrorMessage(error.originalError))
   else if(error instanceof ApiError&&error.status>=400&&error.status<500){
    setFailure(authErrorMessage(error))
    if(error.status===429&&error.retryAfterSeconds){setNow(Date.now());setSubmitAfter(Date.now()+error.retryAfterSeconds*1000)}
   }else{setVerified(null);setSent(null);setCompletion('uncertain')}
  }finally{if(mounted.current)reportBusy(false)}
 }
 if(completion)return <main className="auth-screen password-reset-screen"><div className="password-reset-form"><div className="password-reset-content">
  <h1 ref={resultTitle} tabIndex={-1}>{completion==='done'?'비밀번호를 변경했어요.':'변경 결과를 확인하지 못했어요.'}</h1>
  <p role="status" className="form-help">{completion==='done'?'모든 기기에서 로그아웃됐어요. 새 비밀번호로 다시 로그인해 주세요.':'새 비밀번호로 로그인을 확인해 주세요. 로그인되지 않으면 비밀번호 찾기를 다시 진행해 주세요.'}</p>
 </div><button type="button" className="primary-button" onClick={onLogin}>로그인으로 돌아가기</button></div></main>
 if(verified)return <PasswordResetNewPassword email={normalized} busy={busy} retrySeconds={Math.max(0,Math.ceil((submitAfter-now)/1000))} failure={failure} onSubmit={complete}/>
 if(sent)return <PasswordResetVerification key={sent.challengeId} email={normalized} sent={sent} resendFailure={failure} retryAt={retryAt} pending={busy} api={api} onBusyChange={reportBusy} onResend={()=>void request()} onVerified={value=>{setFailure('');setNow(Date.now());setVerified(value)}}/>
 return <main className="auth-screen password-reset-screen">
  <form autoComplete="off" className="password-reset-form" noValidate aria-busy={busy} onSubmit={event=>{event.preventDefault();void request()}}>
   <div className="password-reset-content">
    <h1 ref={title} tabIndex={-1}>비밀번호 찾기</h1>
    <p className="form-help password-reset-description">계정에 등록된 이메일 주소를 입력해 주세요.</p>
    <label className="field"><span>이메일 주소</span><ClearableInput name="email" type="email" inputMode="email" autoComplete="off" placeholder="이메일 주소" disabled={busy} value={email} onChange={event=>edit(event.target.value)} onClear={()=>edit('')} clearLabel="이메일 주소 지우기" aria-invalid={touched&&!!error} aria-describedby={touched&&error?'reset-email-error':undefined}/></label>
    {touched&&error&&<p id="reset-email-error" className="field-error">{error}</p>}
    <p className="form-help password-reset-google">Google로 가입했다면 Google로 로그인해 주세요.</p>
    {failure&&<p role="alert" className="field-error">{failure}</p>}
   </div>
   <button type="submit" className="primary-button" disabled={!!error||busy||wait>0}>{busy?'요청 중…':wait>0?wait+'초 후 다시 시도':'인증번호 받기'}</button>
  </form>
 </main>
}
