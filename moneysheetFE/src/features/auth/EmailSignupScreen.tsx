import ClearableInput from '../../components/ClearableInput'
import {useCallback,useState} from 'react'
import Icon from '../../components/Icon'
import {useAuth} from './AuthProvider'
import EmailVerificationFields from './EmailVerificationFields'
import GoogleAuthEntry from './GoogleAuthEntry'
import type {SignupConsent} from './SignupConsentDialog'

export type EmailSignupDraft={email:string;password:string;confirmation:string;verificationToken:string;verificationExpiresAt:string}
export const emptyEmailSignupDraft:EmailSignupDraft={email:'',password:'',confirmation:'',verificationToken:'',verificationExpiresAt:''}
export default function EmailSignupScreen({consent,draft,onChange,onNext,onLogin,verificationRevision=0,onCancelSignupReady,onGoogleBusyChange}:{consent?:SignupConsent;onGoogleBusyChange?:(busy:boolean)=>void;onCancelSignupReady?:(cancel:(()=>Promise<boolean>)|null)=>void;draft:EmailSignupDraft;onChange:React.Dispatch<React.SetStateAction<EmailSignupDraft>>;onNext:()=>void;onLogin:()=>void;verificationRevision?:number}){
 const auth=useAuth(),[googleSignup,setGoogleSignup]=useState(false),[showPassword,setShowPassword]=useState(false),[showConfirmation,setShowConfirmation]=useState(false)
 const [verificationPending,setVerificationPending]=useState(false)
 const [touched,setTouched]=useState({email:false,password:false,confirmation:false})
 const email=draft.email.trim().toLowerCase(),length=Array.from(draft.password).length
 const errors={email:!email?'이메일을 입력해 주세요.':email.length>254||!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)?'올바른 이메일 형식을 입력해 주세요.':'',password:length<10||length>20?'비밀번호는 10~20자로 입력해 주세요.':'',confirmation:!draft.confirmation||draft.confirmation!==draft.password?'비밀번호가 일치하지 않아요.':''}
 const verified=!!draft.verificationToken&&Date.parse(draft.verificationExpiresAt)>Date.now()
 const valid=!verificationPending&&!Object.values(errors).some(Boolean)&&verified
 const onVerified=useCallback((verificationToken:string,expiresAt?:string)=>onChange(previous=>({...previous,verificationToken,verificationExpiresAt:expiresAt??''})),[onChange])
 return <main className="auth-screen email-signup-screen">
  {!googleSignup&&<h1>회원가입</h1>}
  {!googleSignup&&<form autoComplete="off" className="form-stack" noValidate onSubmit={event=>{event.preventDefault();setTouched({email:true,password:true,confirmation:true});if(valid&&!auth.busy)onNext()}}>
   <EmailVerificationFields key={verificationRevision} email={draft.email} emailValid={!errors.email} disabled={auth.busy} request={auth.requestEmailVerification} confirm={auth.confirmEmailVerification} onVerified={onVerified} onPendingChange={setVerificationPending} renderEmail={action=><div className="signup-email-row">
    <label className="field"><span>이메일</span><ClearableInput type="email" name="email" autoComplete="off" maxLength={254} required disabled={auth.busy} placeholder="이메일 주소" value={draft.email} onChange={event=>{const value=event.target.value;onChange(previous=>({...previous,email:value,...(value.trim().toLowerCase()!==previous.email.trim().toLowerCase()?{verificationToken:'',verificationExpiresAt:''}:{})}))}} onBlur={()=>setTouched(previous=>({...previous,email:true}))} aria-invalid={touched.email&&!!errors.email} aria-describedby={touched.email&&errors.email?'signup-email-error':undefined} onClear={()=>{const value='';onChange(previous=>({...previous,email:value,...(value.trim().toLowerCase()!==previous.email.trim().toLowerCase()?{verificationToken:'',verificationExpiresAt:''}:{})}))}}/></label>
    {action}{touched.email&&errors.email&&<small id="signup-email-error" className="field-error">{errors.email}</small>}
   </div>}/>
   {(['password','confirmation'] as const).map(field=>{
    const visible=field==='password'?showPassword:showConfirmation,setVisible=field==='password'?setShowPassword:setShowConfirmation,title=field==='password'?'비밀번호':'비밀번호 확인'
    return <div key={field} className="signup-password-field"><label className="field"><span>{title}</span><div className="signup-password-input"><ClearableInput type={visible?'text':'password'} name={field} autoComplete="off" required disabled={auth.busy} placeholder={field==='password'?'10~20자, 공백·한글 사용 가능':'비밀번호를 다시 입력해 주세요'} value={draft[field]} onChange={event=>{const value=event.target.value;onChange(previous=>({...previous,[field]:value}))}} onBlur={()=>setTouched(previous=>({...previous,[field]:true}))} aria-label={title} aria-invalid={touched[field]&&!!errors[field]} aria-describedby={touched[field]&&errors[field]?`signup-${field}-error`:undefined} onClear={()=>{const value='';onChange(previous=>({...previous,[field]:value}))}} trailingSpace/></div></label>
     <button type="button" className="text-button signup-password-toggle" disabled={auth.busy} aria-label={`${title} ${visible?'숨기기':'표시'}`} aria-pressed={visible} onClick={()=>setVisible(value=>!value)}><Icon name={visible?'eye-off':'eye'}/></button>
     {touched[field]&&errors[field]&&<small id={`signup-${field}-error`} className="field-error">{errors[field]}</small>}
    </div>
   })}
   <button className="primary-button" type="submit" disabled={!valid||auth.busy}>다음</button>
  </form>}
  {!googleSignup&&<div className="auth-method-divider"><span>또는</span></div>}
  <GoogleAuthEntry onBusyChange={onGoogleBusyChange} consent={consent} onCancelSignupReady={onCancelSignupReady} rememberMe={true} onSignupModeChange={setGoogleSignup} buttonLabel="Google로 시작하기"/>
  {!googleSignup&&<p className="signup-login-link">이미 계정이 있으신가요? <button type="button" className="text-button" disabled={auth.busy} onClick={onLogin}>로그인</button></p>}
 </main>
}
