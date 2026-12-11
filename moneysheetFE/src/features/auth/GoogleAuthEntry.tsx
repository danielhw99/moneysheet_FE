import {useEffect,useRef,useState} from 'react'
import type {GoogleApi,GoogleStatus} from './googleApi'
import {googleApi} from './googleApi'
import GoogleButton from './GoogleButton'
import {authErrorMessage,useAuth} from './AuthProvider'
import EmailVerificationFields from './EmailVerificationFields'
import LegalNoticeDialog from '../legal/LegalNoticeDialog'
import {SIGNUP_PRIVACY_VERSION,SIGNUP_TERMS_VERSION,type LegalDocumentKind} from '../legal/legalDocuments'

export default function GoogleAuthEntry({rememberMe,onSignupModeChange,buttonLabel,api=googleApi,navigate=(url:string)=>window.location.assign(url)}:{rememberMe:boolean;buttonLabel?:string;onSignupModeChange:(value:boolean)=>void;api?:GoogleApi;navigate?:(url:string)=>void}){
 const auth=useAuth(),[status,setStatus]=useState<GoogleStatus|null>(null),[failure,setFailure]=useState(''),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0),[recovering,setRecovering]=useState(false)
 const working=useRef(false),active=useRef(true),cancelled=useRef(false)
 useEffect(()=>{active.current=true;let current=true;void api.status().then(value=>{if(current){setStatus(value);setRecovering(false);cancelled.current=false;setFailure('');onSignupModeChange(value.enabled&&value.status==='signup_required')}}).catch(()=>{if(current&&cancelled.current)setFailure('Google 상태를 확인하지 못했어요. 다시 확인해 주세요.')});return()=>{current=false;active.current=false;onSignupModeChange(false)}},[api,onSignupModeChange,attempt])
 const run=async(operation:()=>Promise<void>)=>{if(working.current||auth.busy)return;working.current=true;setBusy(true);setFailure('');try{await operation()}catch(error){if(active.current)setFailure(authErrorMessage(error))}finally{working.current=false;if(active.current)setBusy(false)}}
 if(!status?.enabled)return recovering?<section className="google-auth" aria-label="Google 로그인"><p role="status">{failure||'Google 상태를 확인하고 있어요.'}</p><button type="button" disabled={busy||auth.busy} onClick={()=>setAttempt(n=>n+1)}>Google 상태 다시 확인</button></section>:null
 const signup=status.status==='signup_required'
 return <section className="google-auth" aria-label="Google 로그인" aria-busy={busy}>
  {status.status==='error'&&<p role="status" className="form-help">Google 로그인을 완료하지 못했어요. 다시 시도해 주세요.</p>}
  {status.status==='link_required'&&<p role="status" className="form-help">이미 가입한 이메일이에요. 기존 비밀번호로 로그인한 뒤 MY → 계정관리에서 Google 계정을 연결해 주세요.</p>}
  {signup?<GoogleSignupForm status={status} busy={busy||auth.busy} submit={input=>run(async()=>{await api.signup(input);auth.retry()})} cancel={()=>void run(async()=>{await api.cancel();setStatus(null);cancelled.current=true;setRecovering(true);onSignupModeChange(false);setAttempt(n=>n+1)})}/>:<GoogleButton disabled={busy||auth.busy} onClick={()=>void run(async()=>navigate(await api.start({purpose:'login',rememberMe})))}>{buttonLabel}</GoogleButton>}
  {failure&&<p className="field-error" role="alert">{failure}</p>}
 </section>
}
function GoogleSignupForm({status,busy,submit,cancel}:{status:GoogleStatus;busy:boolean;submit:(input:import('./googleApi').GoogleSignup)=>Promise<void>;cancel:()=>void}){
 const auth=useAuth(),[nickname,setNickname]=useState(status.name??''),[useGooglePhoto,setUseGooglePhoto]=useState(status.hasPhoto===true),[photoFailed,setPhotoFailed]=useState(false),[terms,setTerms]=useState(false),[privacy,setPrivacy]=useState(false),[age,setAge]=useState(false),[legal,setLegal]=useState<LegalDocumentKind|null>(null),[token,setToken]=useState('')
 const valid=!!nickname.trim()&&nickname.trim().length<=50&&terms&&privacy&&age&&(!status.emailVerificationRequired||!!token)
 return <form className="form-stack" onSubmit={event=>{event.preventDefault();if(valid&&!busy)void submit({nickname:nickname.trim(),termsAgreed:terms,termsVersion:SIGNUP_TERMS_VERSION,privacyAgreed:privacy,privacyPolicyVersion:SIGNUP_PRIVACY_VERSION,ageConfirmed:age,useGooglePhoto:useGooglePhoto&&!photoFailed,...(token?{verificationToken:token}:{})})}}>
  <h2>Google 계정으로 가입</h2><p className="form-help">{status.email}</p>
  {status.hasPhoto&&status.photoDataUrl&&!photoFailed&&<div className="google-profile-preview"><img src={status.photoDataUrl} alt="Google에서 가져온 프로필 사진" referrerPolicy="no-referrer" onError={()=>{setPhotoFailed(true);setUseGooglePhoto(false)}}/><label className="account-confirm"><input type="checkbox" checked={useGooglePhoto} disabled={busy} onChange={event=>setUseGooglePhoto(event.target.checked)}/>Google 프로필 사진 사용 (선택)</label></div>}
  {photoFailed&&<p className="form-help">사진을 불러오지 못했어요. 기본 이미지로 가입할 수 있어요.</p>}
  <label className="field"><span>닉네임</span><input value={nickname} maxLength={50} required disabled={busy} autoComplete="nickname" onChange={event=>setNickname(event.target.value)}/></label>
  {status.emailVerificationRequired&&<><p className="form-help">이 이메일 주소는 추가 확인이 필요해요.</p><EmailVerificationFields email={status.email!} emailValid disabled={busy} request={auth.requestEmailVerification} confirm={auth.confirmEmailVerification} onVerified={setToken}/></>}
  <label className="account-confirm"><input type="checkbox" checked={terms} disabled={busy||!terms} onChange={event=>setTerms(event.target.checked)}/><button type="button" className="text-button" disabled={busy} onClick={()=>setLegal('terms')}>이용약관 보기</button><span>및 동의 (필수)</span></label>
  <label className="account-confirm"><input type="checkbox" checked={privacy} disabled={busy||!privacy} onChange={event=>setPrivacy(event.target.checked)}/><button type="button" className="text-button" disabled={busy} onClick={()=>setLegal('privacy')}>개인정보처리방침 보기</button><span>및 동의 (필수)</span></label>
  <label className="account-confirm"><input type="checkbox" checked={age} disabled={busy} onChange={event=>setAge(event.target.checked)}/>만 14세 이상입니다. (필수)</label>
  <button type="submit" className="primary-button" disabled={busy||!valid}>{busy?'가입 중…':'가입 완료'}</button><button type="button" className="text-button" disabled={busy} onClick={cancel}>가입 취소</button>
  <LegalNoticeDialog kind={legal} disabled={busy} onClose={()=>setLegal(null)} onAgree={()=>{if(legal==='terms')setTerms(true);if(legal==='privacy')setPrivacy(true)}}/>
 </form>
}
