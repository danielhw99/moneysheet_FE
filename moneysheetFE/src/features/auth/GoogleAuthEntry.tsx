import {readAccounts} from './googleAccounts'
import {useGoogleRedirect} from './googleAuthEnvironment'
import {googlePopupCompleted} from './googlePopupCompleted'
import ClearableInput from '../../components/ClearableInput'
import {useEffect,useRef,useState} from 'react'
import type {GoogleApi,GoogleStatus} from './googleApi'
import {googleApi} from './googleApi'
import GoogleButton from './GoogleButton'
import GoogleIdentityDialog from './GoogleIdentityDialog'
import GoogleAuthDialog,{type GoogleAuthDialogState} from './GoogleAuthDialog'
import {openGoogleLoginPopup,type GoogleLoginPopup} from './googleLoginPopup'
import {authErrorMessage,useAuth} from './AuthProvider'
import EmailVerificationFields from './EmailVerificationFields'
import SignupConsentDialog,{type SignupConsent} from './SignupConsentDialog'
import ProfileAvatar from '../account/ProfileAvatar'
import {clearGoogleSignupConsent,restoreGoogleSignupConsent,saveGoogleSignupConsent} from './googleSignupConsent'
import {SIGNUP_PRIVACY_VERSION,SIGNUP_TERMS_VERSION} from '../legal/legalDocuments'

export default function GoogleAuthEntry({consent,rememberMe,onBusyChange,onSignupModeChange,buttonLabel,onCancelSignupReady,api=googleApi,navigate}:{consent?:SignupConsent;onBusyChange?:(busy:boolean)=>void;rememberMe:boolean;buttonLabel?:string;onCancelSignupReady?:(cancel:(()=>Promise<boolean>)|null)=>void;onSignupModeChange:(value:boolean)=>void;api?:GoogleApi;navigate?:(url:string)=>void}){
 const auth=useAuth(),[status,setStatus]=useState<GoogleStatus|null>(null),[failure,setFailure]=useState(''),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0),[recovering,setRecovering]=useState(false)
 const retryHint=useRef<string|undefined>(undefined)
 const saveShortcut=useRef(true)
 const [identityOpen,setIdentityOpen]=useState(false)
 const [restoredConsent,setRestoredConsent]=useState<SignupConsent|null>(null)
 const [popupState,setPopupState]=useState<GoogleAuthDialogState|null>(null),[starting,setStarting]=useState(false)
 const popup=useRef<GoogleLoginPopup|null>(null),pendingUrl=useRef<string|null>(null)
 useEffect(()=>()=>{popup.current?.cancel()},[])
 const working=useRef(false),active=useRef(true),cancelled=useRef(false)
 useEffect(()=>{onBusyChange?.(busy||identityOpen);return()=>onBusyChange?.(false)},[busy,identityOpen,onBusyChange])
 useEffect(()=>{active.current=true;let current=true;void api.status().then(value=>{if(current){if(value.enabled&&value.status==='signup_required'&&value.email)setRestoredConsent(restoreGoogleSignupConsent(value.email));else{clearGoogleSignupConsent();setRestoredConsent(null)}setStatus(value);setRecovering(false);cancelled.current=false;setFailure('');onSignupModeChange(value.enabled&&value.status==='signup_required')}}).catch(()=>{if(current&&cancelled.current)setFailure('Google 상태를 확인하지 못했어요. 다시 확인해 주세요.')});return()=>{current=false;active.current=false;onSignupModeChange(false)}},[api,onSignupModeChange,attempt])
 const run=async(operation:()=>Promise<void>,refreshSignupOnFailure=false)=>{
  if(working.current||auth.busy)return false
  working.current=true;setBusy(true);setFailure('')
  try{await operation();return true}catch(error){
   if(active.current)setFailure(authErrorMessage(error))
   if(refreshSignupOnFailure&&active.current){
    try{
     const value=await api.status()
     if(active.current){
      setRestoredConsent(value.enabled&&value.status==='signup_required'&&value.email?restoreGoogleSignupConsent(value.email):null)
      setStatus(value);onSignupModeChange(value.enabled&&value.status==='signup_required')
     }
    }catch{/* Preserve the signup error and editable values when status cannot be refreshed. */}
   }
   return false
  }finally{working.current=false;if(active.current)setBusy(false)}
 }
 const cancelSignup=()=>run(async()=>{saveShortcut.current=false;await api.cancel();clearGoogleSignupConsent();setRestoredConsent(null);setStatus(null);cancelled.current=true;setRecovering(true);onSignupModeChange(false);setAttempt(n=>n+1)})
 useEffect(()=>{onCancelSignupReady?.(status?.enabled&&status.status==='signup_required'?cancelSignup:null);return()=>onCancelSignupReady?.(null)},[status,busy,auth.busy,onCancelSignupReady])
 const startGoogle=(prepared?:GoogleLoginPopup|null,save=true,loginHint?:string)=>{
  if(working.current||auth.busy)return
  saveShortcut.current=save
  loginHint=readAccounts().some(account=>account.email===loginHint)?loginHint:undefined
  retryHint.current=loginHint
  const redirect=useGoogleRedirect()
  const child=navigate||redirect?null:prepared!==undefined?prepared:openGoogleLoginPopup()
  popup.current=child;pendingUrl.current=null
  if(!navigate&&!redirect)setPopupState(child?'waiting':'blocked')
  setStarting(true)
  void run(async()=>{
   clearGoogleSignupConsent()
   try{
    const url=await api.start({purpose:'login',rememberMe,...(loginHint?{loginHint}:{})})
    if(!active.current){child?.cancel();return}
    if(consent)saveGoogleSignupConsent(consent)
    pendingUrl.current=url;setStarting(false)
    if(navigate){navigate(url);return}
    if(redirect){window.location.assign(url);return}
    if(!child)return
    child.navigate(url)
    const result=await child.result
    popup.current=null
    if(!active.current)return
    if(result==='returned'||(result==='unavailable'&&await googlePopupCompleted(api,'login'))){
     if(!active.current)return
     const returned=new URL(window.location.href);returned.searchParams.set('google','login');history.replaceState(history.state,'',returned)
     retryHint.current=undefined;setPopupState(null);pendingUrl.current=null;setStatus(null);setRecovering(true);cancelled.current=true;setAttempt(n=>n+1);save && auth.retryGoogle ? auth.retryGoogle() : auth.retry()
    }else{
     await api.cancel();clearGoogleSignupConsent();pendingUrl.current=null
     if(result!=='unavailable')retryHint.current=undefined
     setPopupState(result==='unavailable'?'blocked':null)
    }
   }catch(error){child?.cancel();popup.current=null;if(active.current)setPopupState('error');throw error}
   finally{if(active.current)setStarting(false)}
  })
 }
 const cancelPopup=()=>{
  if(starting)return
  if(popup.current){popup.current.cancel();return}
  void run(async()=>{await api.cancel();retryHint.current=undefined;clearGoogleSignupConsent();pendingUrl.current=null;setPopupState(null)}).then(ok=>{if(!ok&&active.current)setPopupState('error')})
 }
 const continueHere=()=>{
  if(working.current||auth.busy)return
  if(pendingUrl.current){window.location.assign(pendingUrl.current);return}
  if(!readAccounts().some(account=>account.email===retryHint.current))retryHint.current=undefined
  void run(async()=>{const url=await api.start({purpose:'login',rememberMe,...(retryHint.current?{loginHint:retryHint.current}:{})});if(active.current){if(consent)saveGoogleSignupConsent(consent);window.location.assign(url)}}).then(ok=>{if(!ok&&active.current)setPopupState('error')})
 }
 if(!status?.enabled)return recovering?<section className="google-auth" aria-label="Google 로그인"><p role="status">{failure||'Google 상태를 확인하고 있어요.'}</p><button type="button" disabled={busy||auth.busy} onClick={()=>setAttempt(n=>n+1)}>Google 상태 다시 확인</button></section>:null
 const signup=status.status==='signup_required'
 return <section className="google-auth" aria-label="Google 로그인" aria-busy={busy}>
  {status.status==='error'&&<p role="status" className="form-help">Google 로그인을 완료하지 못했어요. 다시 시도해 주세요.</p>}
  {status.status==='link_required'&&<p role="status" className="form-help">이미 가입한 이메일이에요. 기존 비밀번호로 로그인한 뒤 MY → 계정관리에서 Google 계정을 연결해 주세요.</p>}
  {signup?<GoogleSignupForm key={status.resultId??status.email} initialConsent={restoredConsent} status={status} busy={busy||auth.busy} failure={failure} submit={input=>run(async()=>{await api.signup(input);clearGoogleSignupConsent();saveShortcut.current && auth.retryGoogle ? auth.retryGoogle() : auth.retry()},true)} cancel={()=>void cancelSignup()}/>:<GoogleButton disabled={busy||auth.busy} onClick={()=>{if(status.identityEnabled&&!navigate){clearGoogleSignupConsent();if(consent)saveGoogleSignupConsent(consent);setIdentityOpen(true)}else startGoogle()}}>{buttonLabel}</GoogleButton>}
  {identityOpen&&<GoogleIdentityDialog rememberMe={rememberMe} redirect={useGoogleRedirect()} onRedirect={hint=>{setIdentityOpen(false);startGoogle(undefined,true,hint)}} onClose={()=>{clearGoogleSignupConsent();setIdentityOpen(false)}} onFallback={(prepared,save,hint)=>{setIdentityOpen(false);startGoogle(prepared,save,hint)}} onComplete={save=>{saveShortcut.current=save;const returned=new URL(window.location.href);returned.searchParams.set('google','login');history.replaceState(history.state,'',returned);setIdentityOpen(false);setStatus(null);setRecovering(true);cancelled.current=true;setAttempt(n=>n+1);save && auth.retryGoogle ? auth.retryGoogle() : auth.retry()}}/>}
  {popupState&&<GoogleAuthDialog state={popupState} disabled={starting||auth.busy||(busy&&popupState!=='waiting')} onCancel={cancelPopup} onContinue={continueHere} onRetry={()=>startGoogle(undefined,saveShortcut.current,retryHint.current)}/>}
  {failure&&!signup&&<p className="field-error" role="alert">{failure}</p>}
 </section>
}
function GoogleSignupForm({initialConsent,status,busy,submit,cancel,failure}:{initialConsent:SignupConsent|null;status:GoogleStatus;busy:boolean;submit:(input:import('./googleApi').GoogleSignup)=>Promise<unknown>;cancel:()=>void;failure:string}){
 const auth=useAuth(),[nickname,setNickname]=useState(status.name??''),[useGooglePhoto,setUseGooglePhoto]=useState(status.hasPhoto===true),[photoFailed,setPhotoFailed]=useState(false),[consent,setConsent]=useState<SignupConsent|null>(initialConsent),[token,setToken]=useState('')
 const valid=!!nickname.trim()&&nickname.trim().length<=50&&!!consent&&(!status.emailVerificationRequired||!!token)
 if(!consent)return <SignupConsentDialog disabled={busy} failure={failure} onClose={cancel} onContinue={setConsent}/>
 return <form autoComplete="off" className="form-stack google-signup-profile" onSubmit={event=>{event.preventDefault();if(valid&&!busy)void submit({...(status.resultId?{resultId:status.resultId}:{}),nickname:nickname.trim(),...consent,termsVersion:SIGNUP_TERMS_VERSION,privacyPolicyVersion:SIGNUP_PRIVACY_VERSION,useGooglePhoto:useGooglePhoto&&!photoFailed,...(token?{verificationToken:token}:{})})}}>
  <h1>프로필 편집</h1><p className="form-help google-signup-email">{status.email}</p>
  <div className="google-profile-preview">
   {status.hasPhoto&&status.photoDataUrl&&useGooglePhoto&&!photoFailed?<img src={status.photoDataUrl} alt="Google에서 가져온 프로필 사진" referrerPolicy="no-referrer" onError={()=>{setPhotoFailed(true);setUseGooglePhoto(false)}}/>:<ProfileAvatar nickname={nickname}/>}
   {status.hasPhoto&&!photoFailed&&<label className="account-confirm"><input type="checkbox" checked={useGooglePhoto} disabled={busy} onChange={event=>setUseGooglePhoto(event.target.checked)}/>Google 프로필 사진 사용 (선택)</label>}
  </div>
  {photoFailed&&<p className="form-help">사진을 불러오지 못했어요. 기본 이미지로 가입할 수 있어요.</p>}
  <label className="field"><span>닉네임</span><ClearableInput value={nickname} maxLength={50} required disabled={busy} autoComplete="off" onChange={event=>setNickname(event.target.value)} onClear={()=>setNickname('')}/></label>
  {status.emailVerificationRequired&&<><p className="form-help">이 이메일 주소는 추가 확인이 필요해요.</p><EmailVerificationFields email={status.email!} emailValid disabled={busy} request={auth.requestEmailVerification} confirm={auth.confirmEmailVerification} onVerified={setToken}/></>}
  {failure&&<p className="field-error" role="alert">{failure}</p>}
  <button type="submit" className="primary-button" disabled={busy||!valid}>{busy?'저장 중…':'저장'}</button>
 </form>
}
