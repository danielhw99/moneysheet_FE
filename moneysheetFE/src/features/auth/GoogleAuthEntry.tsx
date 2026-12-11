import {useEffect,useRef,useState} from 'react'
import type {GoogleApi,GoogleStatus} from './googleApi'
import {googleApi} from './googleApi'
import GoogleButton from './GoogleButton'
import {authErrorMessage,useAuth} from './AuthProvider'
import EmailVerificationFields from './EmailVerificationFields'
import SignupConsentDialog,{type SignupConsent} from './SignupConsentDialog'
import ProfileAvatar from '../account/ProfileAvatar'
import {SIGNUP_PRIVACY_VERSION,SIGNUP_TERMS_VERSION} from '../legal/legalDocuments'

export default function GoogleAuthEntry({rememberMe,onSignupModeChange,buttonLabel,onCancelSignupReady,api=googleApi,navigate=(url:string)=>window.location.assign(url)}:{rememberMe:boolean;buttonLabel?:string;onCancelSignupReady?:(cancel:(()=>Promise<boolean>)|null)=>void;onSignupModeChange:(value:boolean)=>void;api?:GoogleApi;navigate?:(url:string)=>void}){
 const auth=useAuth(),[status,setStatus]=useState<GoogleStatus|null>(null),[failure,setFailure]=useState(''),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0),[recovering,setRecovering]=useState(false)
 const working=useRef(false),active=useRef(true),cancelled=useRef(false)
 useEffect(()=>{active.current=true;let current=true;void api.status().then(value=>{if(current){setStatus(value);setRecovering(false);cancelled.current=false;setFailure('');onSignupModeChange(value.enabled&&value.status==='signup_required')}}).catch(()=>{if(current&&cancelled.current)setFailure('Google 상태를 확인하지 못했어요. 다시 확인해 주세요.')});return()=>{current=false;active.current=false;onSignupModeChange(false)}},[api,onSignupModeChange,attempt])
 const run=async(operation:()=>Promise<void>)=>{if(working.current||auth.busy)return false;working.current=true;setBusy(true);setFailure('');try{await operation();return true}catch(error){if(active.current)setFailure(authErrorMessage(error));return false}finally{working.current=false;if(active.current)setBusy(false)}}
 const cancelSignup=()=>run(async()=>{await api.cancel();setStatus(null);cancelled.current=true;setRecovering(true);onSignupModeChange(false);setAttempt(n=>n+1)})
 useEffect(()=>{onCancelSignupReady?.(status?.enabled&&status.status==='signup_required'?cancelSignup:null);return()=>onCancelSignupReady?.(null)},[status,busy,auth.busy,onCancelSignupReady])
 if(!status?.enabled)return recovering?<section className="google-auth" aria-label="Google 로그인"><p role="status">{failure||'Google 상태를 확인하고 있어요.'}</p><button type="button" disabled={busy||auth.busy} onClick={()=>setAttempt(n=>n+1)}>Google 상태 다시 확인</button></section>:null
 const signup=status.status==='signup_required'
 return <section className="google-auth" aria-label="Google 로그인" aria-busy={busy}>
  {status.status==='error'&&<p role="status" className="form-help">Google 로그인을 완료하지 못했어요. 다시 시도해 주세요.</p>}
  {status.status==='link_required'&&<p role="status" className="form-help">이미 가입한 이메일이에요. 기존 비밀번호로 로그인한 뒤 MY → 계정관리에서 Google 계정을 연결해 주세요.</p>}
  {signup?<GoogleSignupForm status={status} busy={busy||auth.busy} failure={failure} submit={input=>run(async()=>{await api.signup(input);auth.retry()})} cancel={()=>void cancelSignup()}/>:<GoogleButton disabled={busy||auth.busy} onClick={()=>void run(async()=>navigate(await api.start({purpose:'login',rememberMe})))}>{buttonLabel}</GoogleButton>}
  {failure&&!signup&&<p className="field-error" role="alert">{failure}</p>}
 </section>
}
function GoogleSignupForm({status,busy,submit,cancel,failure}:{status:GoogleStatus;busy:boolean;submit:(input:import('./googleApi').GoogleSignup)=>Promise<unknown>;cancel:()=>void;failure:string}){
 const auth=useAuth(),[nickname,setNickname]=useState(status.name??''),[useGooglePhoto,setUseGooglePhoto]=useState(status.hasPhoto===true),[photoFailed,setPhotoFailed]=useState(false),[consent,setConsent]=useState<SignupConsent|null>(null),[token,setToken]=useState('')
 const valid=!!nickname.trim()&&nickname.trim().length<=50&&!!consent&&(!status.emailVerificationRequired||!!token)
 if(!consent)return <SignupConsentDialog disabled={busy} failure={failure} onClose={cancel} onContinue={setConsent}/>
 return <form className="form-stack google-signup-profile" onSubmit={event=>{event.preventDefault();if(valid&&!busy)void submit({nickname:nickname.trim(),...consent,termsVersion:SIGNUP_TERMS_VERSION,privacyPolicyVersion:SIGNUP_PRIVACY_VERSION,useGooglePhoto:useGooglePhoto&&!photoFailed,...(token?{verificationToken:token}:{})})}}>
  <h1>프로필 편집</h1><p className="form-help google-signup-email">{status.email}</p>
  <div className="google-profile-preview">
   {status.hasPhoto&&status.photoDataUrl&&useGooglePhoto&&!photoFailed?<img src={status.photoDataUrl} alt="Google에서 가져온 프로필 사진" referrerPolicy="no-referrer" onError={()=>{setPhotoFailed(true);setUseGooglePhoto(false)}}/>:<ProfileAvatar nickname={nickname}/>}
   {status.hasPhoto&&!photoFailed&&<label className="account-confirm"><input type="checkbox" checked={useGooglePhoto} disabled={busy} onChange={event=>setUseGooglePhoto(event.target.checked)}/>Google 프로필 사진 사용 (선택)</label>}
  </div>
  {photoFailed&&<p className="form-help">사진을 불러오지 못했어요. 기본 이미지로 가입할 수 있어요.</p>}
  <label className="field"><span>닉네임</span><input value={nickname} maxLength={50} required disabled={busy} autoComplete="nickname" onChange={event=>setNickname(event.target.value)}/></label>
  {status.emailVerificationRequired&&<><p className="form-help">이 이메일 주소는 추가 확인이 필요해요.</p><EmailVerificationFields email={status.email!} emailValid disabled={busy} request={auth.requestEmailVerification} confirm={auth.confirmEmailVerification} onVerified={setToken}/></>}
  {failure&&<p className="field-error" role="alert">{failure}</p>}
  <button type="submit" className="primary-button" disabled={busy||!valid}>{busy?'가입 중…':'가입 완료'}</button><button type="button" className="text-button" disabled={busy} onClick={cancel}>가입 취소</button>
 </form>
}
