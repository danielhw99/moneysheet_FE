import ClearableInput from '../../components/ClearableInput'
import {useEffect,useRef,useState} from 'react'
import {ApiError} from '../../api/httpClient'
import Icon from '../../components/Icon'
import ProfileAvatar from '../account/ProfileAvatar'
import {SIGNUP_PRIVACY_VERSION,SIGNUP_TERMS_VERSION} from '../legal/legalDocuments'
import {authErrorMessage,useAuth} from './AuthProvider'
import type {EmailSignupDraft} from './EmailSignupScreen'
import type {SignupConsent} from './SignupConsentDialog'

export default function SignupProfileScreen({draft,consent,nickname,setNickname,file,setFile,onReverify,onLogin}:{draft:EmailSignupDraft;consent?:SignupConsent;nickname:string;setNickname:(value:string)=>void;file:File|null;setFile:(value:File|null)=>void;onReverify:()=>void;onLogin:()=>void}){
 const auth=useAuth(),input=useRef<HTMLInputElement>(null),working=useRef(false)
 const [preview,setPreview]=useState<string|null>(null),[photoError,setPhotoError]=useState(''),[failure,setFailure]=useState(''),[nameError,setNameError]=useState(''),[touched,setTouched]=useState(false),[recovery,setRecovery]=useState(false)
 const [now,setNow]=useState(Date.now)
 const expiresAt=Date.parse(draft.verificationExpiresAt)
 const verified=!!draft.verificationToken&&expiresAt>now
 useEffect(()=>{setNow(Date.now());if(!Number.isFinite(expiresAt))return;const timer=window.setTimeout(()=>setNow(Date.now()),Math.max(0,expiresAt-Date.now()));return()=>window.clearTimeout(timer)},[expiresAt,draft.verificationToken])
 const name=nickname.trim(),length=Array.from(name).length,validName=length>=1&&length<=50
 const valid=validName&&verified&&consent?.termsAgreed&&consent.privacyAgreed&&consent.ageConfirmed&&!recovery
 useEffect(()=>{if(!file){setPreview(null);return}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url)},[file])
 const choose=(event:React.ChangeEvent<HTMLInputElement>)=>{
  const selected=event.target.files?.[0];event.target.value='';if(!selected)return
  setPhotoError('')
  if(!['image/jpeg','image/png'].includes(selected.type)||selected.size===0){setPhotoError('JPEG 또는 PNG 사진을 선택해 주세요.');return}
  if(selected.size>5*1024*1024){setPhotoError('사진은 5MiB 이하로 선택해 주세요.');return}
  setFile(selected)
 }
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();setTouched(true)
  if(!valid||!consent||auth.busy||working.current)return
  working.current=true;setFailure('');setNameError('')
  try {await auth.signup({email:draft.email.trim().toLowerCase(),password:draft.password,nickname:name,verificationToken:draft.verificationToken,...consent,termsVersion:SIGNUP_TERMS_VERSION,privacyPolicyVersion:SIGNUP_PRIVACY_VERSION},file??undefined)}
  catch(error){
   setFailure(authErrorMessage(error))
   if(error instanceof ApiError){
    setNameError(error.fieldErrors.find(field=>field.field==='nickname')?.message??'')
    if(error.code==='SIGNUP_LOGIN_REQUIRED')setRecovery(true)
    if(error.fieldErrors.some(field=>field.field==='verificationToken'))onReverify()
   }
  } finally {working.current=false}
 }
 const shownNameError=nameError||(touched&&!validName?'닉네임을 1~50자로 입력해 주세요.':'')
 return <main className="auth-screen signup-profile-screen">
  <h1>프로필 편집</h1>
  <form autoComplete="off" className="form-stack" onSubmit={submit} noValidate aria-busy={auth.busy}>
   <section className="signup-profile-photo" aria-label="프로필 사진 설정">
    <div className="signup-avatar-edit"><ProfileAvatar url={preview} nickname={nickname}/><button type="button" className="secondary-button" aria-label="프로필 사진 선택" disabled={auth.busy||recovery} onClick={()=>input.current?.click()}><Icon name="edit"/></button></div>
    <input ref={input} type="file" accept="image/jpeg,image/png" aria-label="프로필 사진 파일" hidden disabled={auth.busy||recovery} onChange={choose}/>
    {file&&<button type="button" className="text-button" disabled={auth.busy||recovery} onClick={()=>{setFile(null);setPhotoError('')}}>선택한 사진 삭제</button>}
    {photoError&&<p className="field-error" role="alert">{photoError}</p>}
   </section>
   <label className="field"><span>닉네임</span><ClearableInput name="nickname" autoComplete="off" required placeholder="닉네임을 입력해 주세요" value={nickname} disabled={auth.busy||recovery} onChange={event=>{setNickname(event.target.value);setNameError('');setFailure('')}} onBlur={()=>setTouched(true)} aria-invalid={!!shownNameError} aria-describedby={shownNameError?'signup-nickname-error':undefined} onClear={()=>{setNickname('');setNameError('');setFailure('')}}/></label>
   {shownNameError&&<small className="field-error" id="signup-nickname-error">{shownNameError}</small>}
   {!verified&&!recovery&&<><p className="form-help" role="status">이메일 인증이 만료됐어요. 인증을 다시 진행해 주세요.</p><button type="button" className="secondary-button" disabled={auth.busy} onClick={onReverify}>이메일 재인증</button></>}
   {failure&&<p className="field-error" role="alert">{failure}</p>}
   {recovery?<button type="button" className="primary-button" disabled={auth.busy} onClick={onLogin}>이메일 로그인으로 계속</button>:<button type="submit" className="primary-button" disabled={!valid||auth.busy}>{auth.busy?'가입 중…':'가입 완료'}</button>}
  </form>
 </main>
}
