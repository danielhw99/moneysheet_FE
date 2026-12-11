import {ApiError} from '../../api/httpClient'
import {useEffect,useRef,useState} from 'react'
import type {GoogleApi,GoogleStatus} from './googleApi'
import {googleApi} from './googleApi'
import GoogleButton from './GoogleButton'
import {authErrorMessage,useAuth} from './AuthProvider'
import EmailVerificationFields from './EmailVerificationFields'
import SignupConsentDialog,{type SignupConsent} from './SignupConsentDialog'
import {SIGNUP_PRIVACY_VERSION,SIGNUP_TERMS_VERSION} from '../legal/legalDocuments'

export default function GoogleAuthEntry({rememberMe,onSignupModeChange,buttonLabel,onCancelSignupReady,api=googleApi,navigate=(url:string)=>window.location.assign(url)}:{rememberMe:boolean;buttonLabel?:string;onCancelSignupReady?:(cancel:(()=>Promise<boolean>)|null)=>void;onSignupModeChange:(value:boolean)=>void;api?:GoogleApi;navigate?:(url:string)=>void}){
 const auth=useAuth(),[status,setStatus]=useState<GoogleStatus|null>(null),[failure,setFailure]=useState(''),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0),[recovering,setRecovering]=useState(false)
 const working=useRef(false),active=useRef(true),cancelled=useRef(false)
 useEffect(()=>{active.current=true;let current=true;void api.status().then(value=>{if(current){setStatus(value);setRecovering(false);cancelled.current=false;setFailure('');onSignupModeChange(value.enabled&&value.status==='signup_required')}}).catch(()=>{if(current&&cancelled.current)setFailure('Google 상태를 확인하지 못했어요. 다시 확인해 주세요.')});return()=>{current=false;active.current=false;onSignupModeChange(false)}},[api,onSignupModeChange,attempt])
 const run=async(operation:()=>Promise<void>,onFailure?:(error:unknown)=>void)=>{if(working.current||auth.busy)return false;working.current=true;setBusy(true);setFailure('');try{await operation();return true}catch(error){if(active.current){setFailure(error instanceof ApiError?error.fieldErrors.find(field=>field.field==='nickname')?.message||authErrorMessage(error):authErrorMessage(error));onFailure?.(error)}return false}finally{working.current=false;if(active.current)setBusy(false)}}
 const cancelSignup=()=>run(async()=>{await api.cancel();setStatus(null);cancelled.current=true;setRecovering(true);onSignupModeChange(false);setAttempt(n=>n+1)})
 useEffect(()=>{onCancelSignupReady?.(status?.enabled&&status.status==='signup_required'?cancelSignup:null);return()=>onCancelSignupReady?.(null)},[status,busy,auth.busy,onCancelSignupReady])
 if(!status?.enabled)return recovering?<section className="google-auth" aria-label="Google 로그인"><p role="status">{failure||'Google 상태를 확인하고 있어요.'}</p><button type="button" disabled={busy||auth.busy} onClick={()=>setAttempt(n=>n+1)}>Google 상태 다시 확인</button></section>:null
 const signup=status.status==='signup_required'
 return <section className="google-auth" aria-label="Google 로그인" aria-busy={busy}>
  {status.status==='error'&&<p role="status" className="form-help">Google 로그인을 완료하지 못했어요. 다시 시도해 주세요.</p>}
  {status.status==='link_required'&&<p role="status" className="form-help">이미 가입한 이메일이에요. 기존 비밀번호로 로그인한 뒤 MY → 계정관리에서 Google 계정을 연결해 주세요.</p>}
  {signup?<GoogleSignupForm status={status} busy={busy||auth.busy} failure={failure} submit={(input,onFailure)=>run(async()=>{await api.signup(input);auth.retry()},onFailure)} cancel={()=>void cancelSignup()}/>:<GoogleButton disabled={busy||auth.busy} onClick={()=>void run(async()=>navigate(await api.start({purpose:'login',rememberMe})))}>{buttonLabel}</GoogleButton>}
  {failure&&!signup&&<p className="field-error" role="alert">{failure}</p>}
 </section>
}
function GoogleSignupForm({status,busy,submit,cancel,failure}:{status:GoogleStatus;busy:boolean;submit:(input:import('./googleApi').GoogleSignup,onFailure:(error:unknown)=>void)=>Promise<boolean>;cancel:()=>void;failure:string}){
 const auth=useAuth(),[nickname,setNickname]=useState(status.name?.trim()??''),[consent,setConsent]=useState<SignupConsent|null>(null),[token,setToken]=useState(''),[needsName,setNeedsName]=useState(!status.name?.trim()),[retry,setRetry]=useState(false),[completed,setCompleted]=useState(false),[recovery,setRecovery]=useState(false),[verificationRevision,setVerificationRevision]=useState(0)
 const validName=!!nickname.trim()&&nickname.trim().length<=50
 const verified=!status.emailVerificationRequired||!!token
 const finish=async(value:SignupConsent)=>{
  if(!validName||!verified||busy||recovery)return
  setRetry(false)
  const success=await submit({nickname:nickname.trim(),...value,termsVersion:SIGNUP_TERMS_VERSION,privacyPolicyVersion:SIGNUP_PRIVACY_VERSION,useGooglePhoto:true,...(token?{verificationToken:token}:{})},error=>{
   if(error instanceof ApiError){
    if(error.fieldErrors.some(field=>field.field==='nickname'))setNeedsName(true)
    if(error.fieldErrors.some(field=>field.field==='verificationToken')){setToken('');setVerificationRevision(previous=>previous+1)}
    if(error.status===0||error.status>=500||error.status===401)setRecovery(true)
   }else setRecovery(true)
  })
  if(success)setCompleted(true);else setRetry(true)
 }
 if(!consent)return <SignupConsentDialog disabled={busy} failure={failure} onClose={cancel} onContinue={value=>{setConsent(value);if(validName&&verified)void finish(value)}}/>
 return <section className="google-signup-flow" aria-busy={busy}>
  <h1>{busy||completed?'가입 중':'가입 정보 확인'}</h1>
  {busy||completed?<p className="form-help" role="status">Google 정보로 가입하고 있어요.</p>:<>
   {recovery?<><p className="form-help">가입 결과를 확인하지 못했어요. 가입 상태를 다시 확인해 주세요.</p><button type="button" className="primary-button" disabled={busy} onClick={auth.retry}>가입 상태 다시 확인</button></>:<form className="form-stack" noValidate onSubmit={event=>{event.preventDefault();void finish(consent)}}>
    {needsName&&<><p className="form-help">Google 이름을 사용할 수 없어요. 사용할 닉네임을 입력해 주세요.</p><label className="field"><span>닉네임</span><input value={nickname} maxLength={50} required autoComplete="nickname" disabled={busy} onChange={event=>setNickname(event.target.value)}/></label></>}
    {status.emailVerificationRequired&&<><p className="form-help">이 이메일 주소는 추가 확인이 필요해요.</p><EmailVerificationFields key={verificationRevision} email={status.email!} emailValid disabled={busy} request={auth.requestEmailVerification} confirm={auth.confirmEmailVerification} onVerified={setToken}/></>}
    <button type="submit" className="primary-button" disabled={busy||!validName||!verified}>{retry?'가입 다시 시도':'가입 완료'}</button>
   </form>}
  </>}
  {failure&&<p className="field-error" role="alert">{failure}</p>}
  <button type="button" className="text-button" disabled={busy} onClick={cancel}>가입 취소</button>
 </section>
}
