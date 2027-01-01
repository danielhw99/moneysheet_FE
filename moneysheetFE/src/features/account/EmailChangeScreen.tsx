import {useAccountPolicy} from './useAccountPolicy'
import AccountPolicyNotice from './AccountPolicyNotice'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import FeedbackDialog from '../../components/FeedbackDialog'
import Header from '../../components/Header'
import ClearableInput from '../../components/ClearableInput'
import {authErrorMessage,useAuth} from '../auth/AuthProvider'
import {googleApi,type AuthenticationMethods} from '../auth/googleApi'
import {ApiError} from '../../api/httpClient'
import {emailChangeApi,EmailChangeNotSentError,type EmailChangeApi,type EmailChangeSent,type EmailChangeVerified} from './emailChangeApi'
import {useGoogleAccountPopup} from './useGoogleAccountPopup'
import {emailChangeReturn,saveEmailChangeReturn,clearEmailChangeReturn} from './emailChangeReturn'
import EmailChangeVerification from './EmailChangeVerification'
import './email-change.css'

export default function EmailChangeScreen({onBack,accountMenu,api=emailChangeApi}:{onBack:()=>void;accountMenu?:ReactNode;api?:EmailChangeApi}){
 const auth=useAuth()
 const policy=useAccountPolicy()
 const title=useRef<HTMLHeadingElement>(null)
 const [confirming,setConfirming]=useState(false)
 const [changing,setChanging]=useState(false)
 const changingRef=useRef(false)
 const [googleReady,setGoogleReady]=useState(false)
 const [methods,setMethods]=useState<AuthenticationMethods|null>(null)
 const [password,setPassword]=useState('')
 const [verified,setVerified]=useState<EmailChangeVerified|null>(null)
 const [sent,setSent]=useState<EmailChangeSent|null>(null)
 const [sending,setSending]=useState(false)
 const [sendError,setSendError]=useState('')
 const [retryAt,setRetryAt]=useState(0)
 const [now,setNow]=useState(Date.now)
 const working=useRef(false),mounted=useRef(false)
 const latest=useRef(auth);latest.current=auth
 const owner=useRef(auth.sessionKey)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 useEffect(()=>{if(!retryAt)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[retryAt])
 const wait=Math.max(0,Math.ceil((retryAt-now)/1000))
 const requestCode=async(event:React.FormEvent)=>{
  event.preventDefault()
  const normalized=email.trim().toLowerCase()
  if(!policy.allowed||policy.loading||!valid||passwordEnabled===null||(passwordEnabled===false&&!googleReady)||auth.busy||popup.busy||working.current||wait>0||owner.current!==auth.sessionKey||!auth.profile)return
  working.current=true;setSending(true);setSendError('');setVerified(null)
  const session=auth.sessionKey
  const current=()=>mounted.current&&latest.current.sessionKey===session
  try{
   const value=await api.request({newEmail:normalized,...(passwordEnabled?{currentPassword:password}:{})})
   if(current()){clearEmailChangeReturn();setGoogleReady(false);const time=Date.now();setNow(time);setRetryAt(time+value.resendAfterSeconds*1000);setSent(value);setPassword('');setEmail(normalized)}
  }catch(error){
   policy.handleError(error)
   if(current()){
    setGoogleReady(false);clearEmailChangeReturn();setSendError(error instanceof ApiError&&error.code==='INVALID_CREDENTIALS'?(passwordEnabled?'현재 비밀번호를 확인해 주세요.':'Google 본인 확인이 만료됐어요. 다시 확인해 주세요.'):error instanceof ApiError&&error.code==='EMAIL_ALREADY_EXISTS'?'이미 사용 중인 이메일 주소입니다. 다른 주소를 입력해 주세요.':authErrorMessage(error))
    if(error instanceof ApiError&&error.retryAfterSeconds){const time=Date.now();setNow(time);setRetryAt(time+error.retryAfterSeconds*1000)}
   }
  }finally{working.current=false;if(current())setSending(false)}
 }
 const [email,setEmail]=useState(()=>{const value=emailChangeReturn();return value&&value.userId===auth.profile?.id?value.email:''})
 const normalized=email.trim().toLowerCase()
 const [passwordEnabled,setPasswordEnabled]=useState<boolean|null>(null)
 const valid=normalized.length<=254&&/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(normalized)&&normalized!==auth.profile?.email.toLowerCase()&&(passwordEnabled===false||Array.from(password).length>=1&&Array.from(password).length<=128)
 const [failure,setFailure]=useState(false)
 const [attempt,setAttempt]=useState(0)
 useEffect(()=>{title.current?.focus({preventScroll:true})},[sent,verified])
 useEffect(()=>{
  let active=true
  setPasswordEnabled(null);setGoogleReady(false);setFailure(false)
  void(async()=>{
   const status=await googleApi.status()
   const methods=status.enabled?await googleApi.methods():{passwordEnabled:true,userId:auth.profile?.id}
   if(active){if(methods.userId!==undefined&&methods.userId!==auth.profile?.id)throw new Error('Account changed');setMethods(methods as AuthenticationMethods);setPasswordEnabled(methods.passwordEnabled);if(!methods.passwordEnabled&&status.status==='email_change_verified'&&emailChangeReturn()?.userId===auth.profile?.id)setGoogleReady(true)}
  })().catch(()=>{if(active)setFailure(true)})
  return()=>{active=false}
 },[auth.profile?.id,attempt])
 const popup=useGoogleAccountPopup(googleApi,async purpose=>{
  if(purpose==='email_change'&&mounted.current&&latest.current.sessionKey===owner.current)setGoogleReady(true)
 },undefined,auth.sessionKey,auth.profile?.id,auth.profile&&methods?.userId===auth.profile.id&&methods.googleEmail?{nickname:auth.profile.nickname,email:methods.googleEmail}:undefined)
 const popupWasOpen=useRef(false)
 useEffect(()=>{
  if(popup.busy)popupWasOpen.current=true
  else if(popupWasOpen.current){popupWasOpen.current=false;if(!googleReady)clearEmailChangeReturn()}
 },[popup.busy,googleReady])
 const blocked=sending||auth.busy||popup.busy||policy.loading||!policy.allowed
 const startGoogle=async()=>{
  if(blocked||!valid||passwordEnabled!==false||!auth.profile||owner.current!==auth.sessionKey)return
  setSendError('');setGoogleReady(false)
  if(!saveEmailChangeReturn(auth.profile.id,normalized)){setSendError('본인 확인을 시작하지 못했어요. 브라우저 저장 공간을 확인해 주세요.');return}
  await popup.authorize({purpose:'email_change'})
 }
 const editEmail=(value:string)=>{setEmail(value);setSendError('');setGoogleReady(false);clearEmailChangeReturn()}
 const changeEmail=async()=>{
  if(changingRef.current||auth.busy||policy.loading||!policy.allowed||!verified||owner.current!==auth.sessionKey||!auth.profile)return
  if(Date.now()>=Date.parse(verified.expiresAt)){
   setVerified(null);setSent(null);setConfirming(false);setSendError('인증 시간이 만료됐어요. 새 인증번호를 받아 주세요.');return
  }
  changingRef.current=true;setChanging(true)
  const session=auth.sessionKey
  try{await auth.changeEmail({newEmail:normalized,verificationToken:verified.verificationToken},auth.profile.id)}
  catch(error){
   policy.handleError(error)
   if(!mounted.current||latest.current.sessionKey!==session)return
   if(error instanceof EmailChangeNotSentError)throw error.originalError
   setVerified(null);setSent(null);setConfirming(false)
   if(error instanceof ApiError&&error.retryAfterSeconds){const time=Date.now();setNow(time);setRetryAt(time+error.retryAfterSeconds*1000)}
   setSendError(error instanceof ApiError&&error.code==='EMAIL_ALREADY_EXISTS'?'이미 사용 중인 이메일 주소입니다. 다른 주소를 입력해 주세요.':authErrorMessage(error))
  }finally{changingRef.current=false;if(mounted.current)setChanging(false)}
 }
 if(policy.protectedAccount)return <main className="detail-shell settings-screen email-change-screen" aria-busy={policy.loading}>
  <Header title="이메일 주소 변경" onBack={onBack} right={accountMenu}/>
  <section className="email-change-content"><AccountPolicyNotice policy={policy}/></section>
 </main>
 if(verified&&(changing||Date.parse(verified.expiresAt)>now))return <main className="detail-shell settings-screen email-change-screen">
  <Header title="이메일 주소 변경" onBack={()=>{if(!changingRef.current){setVerified(null);setSent(null)}}} right={accountMenu}/>
  <section className="email-change-content">
   <AccountPolicyNotice policy={policy}/>
   <h1 ref={title} tabIndex={-1}>이메일 인증을 마쳤어요.</h1>
   <p className="form-help">{email}</p>
   <div className="email-change-actions"><button type="button" className="primary-button" disabled={changing||auth.busy||policy.loading||!policy.allowed||owner.current!==auth.sessionKey} onClick={()=>setConfirming(true)}>이메일 변경</button></div>
  </section>
  <FeedbackDialog open={confirming} mode="confirm" title="이메일 주소를 변경할까요?" description={normalized+'으로 변경하면 모든 기기에서 로그아웃됩니다.'} confirmLabel="이메일 변경" onClose={()=>setConfirming(false)} onConfirm={changeEmail} confirmDisabled={changing||auth.busy||policy.loading||!policy.allowed||owner.current!==auth.sessionKey}/>
 </main>
 if(sent)return <EmailChangeVerification key={sent.challengeId} email={email} sent={sent} disabled={policy.loading||!policy.allowed} policyNotice={<AccountPolicyNotice policy={policy}/>} retryAt={retryAt} api={api} accountMenu={accountMenu} onBack={()=>{setVerified(null);setSent(null)}} onVerified={value=>{setConfirming(false);setNow(Date.now());setVerified(value)}}/>
 return <main className="detail-shell settings-screen email-change-screen">
  <Header title="이메일 주소 변경" onBack={()=>{if(!working.current&&!popup.busy){clearEmailChangeReturn();onBack()}}} right={accountMenu}/>
  <form autoComplete="off" className="email-change-content" onSubmit={requestCode} noValidate aria-busy={sending}>
   <AccountPolicyNotice policy={policy}/>
   <h1 ref={title} tabIndex={-1}>새 이메일 주소를<br/>입력해 주세요.</h1>
   <p className="form-help">변경 후 모든 기기에서 로그아웃됩니다.</p>
   <div className="email-change-current"><span>현재 이메일 주소</span><strong>{auth.profile?.email}</strong></div>
   <label className="field"><span>새 이메일 주소</span><ClearableInput disabled={blocked} type="email" autoComplete="off" inputMode="email" placeholder="이메일 주소" value={email} onChange={event=>editEmail(event.target.value)} onClear={()=>editEmail('')} clearLabel="새 이메일 주소 지우기"/></label>
   {passwordEnabled===true&&<label className="field"><span>현재 비밀번호</span><ClearableInput type="password" autoComplete="off" value={password} disabled={blocked} onChange={event=>{setPassword(event.target.value);setSendError('')}} onClear={()=>{setPassword('');setSendError('')}} clearLabel="현재 비밀번호 지우기"/></label>}
   {(sendError||popup.failure)&&<p role="alert" className="field-error">{sendError||popup.failure}</p>}
   {passwordEnabled!==null&&<p className="form-help">{passwordEnabled?'현재 비밀번호로 본인 확인 후 인증번호를 보내드립니다.':'연결된 Google 계정으로 본인 확인 후 인증번호를 보내드립니다.'}</p>}
   {failure&&<div role="alert"><p>로그인 방법을 확인하지 못했어요.</p><button type="button" className="secondary-button" onClick={()=>setAttempt(value=>value+1)}>다시 시도</button></div>}
   <div className="email-change-actions">{passwordEnabled===false&&!googleReady?<button type="button" className="primary-button" disabled={!valid||blocked||wait>0} onClick={()=>void startGoogle()}>Google 본인 확인</button>:<button type="submit" className="primary-button" disabled={!valid||passwordEnabled===null||blocked||wait>0}>{sending?'보내는 중…':wait>0?wait+'초 후 다시 시도':'인증번호 받기'}</button>}</div>
  </form>
  {popup.dialog}
 </main>
}
