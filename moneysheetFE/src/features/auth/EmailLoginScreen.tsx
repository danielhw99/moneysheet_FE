import ClearableInput from '../../components/ClearableInput'
import {useRef,useState} from 'react'
import {ApiError} from '../../api/httpClient'
import Icon from '../../components/Icon'
import FeedbackDialog from '../../components/FeedbackDialog'
import {publicLegalPath} from '../legal/publicLegalLinks'
import {authErrorMessage,useAuth} from './AuthProvider'
export default function EmailLoginScreen({onSignup}:{onSignup:()=>void}){
 const auth=useAuth(),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[visible,setVisible]=useState(false),[forgot,setForgot]=useState(false),[failure,setFailure]=useState(''),[fields,setFields]=useState<Record<string,string>>({}),[touched,setTouched]=useState(false)
 const working=useRef(false),forgotButton=useRef<HTMLButtonElement>(null)
 const normalized=email.trim().toLowerCase(),errors={email:!normalized?'이메일을 입력해 주세요.':normalized.length>254||!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(normalized)?'올바른 이메일 형식을 입력해 주세요.':'',password:!password?'비밀번호를 입력해 주세요.':Array.from(password).length>128?'비밀번호는 128자 이내로 입력해 주세요.':''}
 const valid=!errors.email&&!errors.password
 return <main className="auth-screen email-login-screen">
  <h1>로그인</h1>{auth.notice&&<p className="form-help" role="status">{auth.notice}</p>}
  <form className="form-stack" noValidate aria-busy={auth.busy} onSubmit={async event=>{
   event.preventDefault();setTouched(true);if(!valid||auth.busy||working.current)return
   working.current=true;setFailure('');setFields({})
   try {await auth.login({email:normalized,password,rememberMe:true})}
   catch(error){setFailure(authErrorMessage(error));if(error instanceof ApiError)setFields(Object.fromEntries(error.fieldErrors.map(field=>[field.field,field.message])))}
   finally{working.current=false}
  }}>
   <div className="email-login-card">
    <label className="field"><span>이메일</span><ClearableInput name="email" type="email" autoComplete="email" maxLength={254} required placeholder="이메일 주소" disabled={auth.busy} value={email} onChange={event=>{setEmail(event.target.value);setFailure('');setFields(previous=>({...previous,email:''}))}} aria-invalid={!!fields.email||touched&&!!errors.email} aria-describedby={fields.email||touched&&errors.email?'login-email-error':undefined} onClear={()=>{setEmail('');setFailure('');setFields(previous=>({...previous,email:''}))}}/></label>
    {(fields.email||touched&&errors.email)&&<small className="field-error" id="login-email-error">{fields.email||errors.email}</small>}
    <div className="email-login-password"><label className="field"><span>비밀번호</span><ClearableInput name="password" type={visible?'text':'password'} autoComplete="current-password" required placeholder="비밀번호" disabled={auth.busy} value={password} onChange={event=>{setPassword(event.target.value);setFailure('');setFields(previous=>({...previous,password:''}))}} aria-invalid={!!fields.password||touched&&!!errors.password} aria-describedby={fields.password||touched&&errors.password?'login-password-error':undefined} onClear={()=>{setPassword('');setFailure('');setFields(previous=>({...previous,password:''}))}} trailingSpace/></label><button type="button" className="text-button" disabled={auth.busy} aria-label={`비밀번호 ${visible?'숨기기':'표시'}`} aria-pressed={visible} onClick={()=>setVisible(value=>!value)}><Icon name={visible?'eye-off':'eye'}/></button></div>
    {(fields.password||touched&&errors.password)&&<small className="field-error" id="login-password-error">{fields.password||errors.password}</small>}
   </div>
   <button ref={forgotButton} type="button" className="text-button login-forgot-link" disabled={auth.busy} onClick={()=>setForgot(true)}>비밀번호 찾기</button>
   {failure&&<p className="field-error" role="alert">{failure}</p>}
   <button className="primary-button" type="submit" disabled={!valid||auth.busy}>{auth.busy?'로그인 중…':'로그인'}</button>
  </form>
  <p className="signup-login-link">계정이 없으신가요? <button type="button" className="text-button" disabled={auth.busy} onClick={onSignup}>계정 등록</button></p>
  <nav className="auth-legal-links" aria-label="공개 서비스 안내"><a href={publicLegalPath('terms',import.meta.env.BASE_URL)} target="_blank" rel="noopener noreferrer">이용약관</a><a href={publicLegalPath('privacy',import.meta.env.BASE_URL)} target="_blank" rel="noopener noreferrer">개인정보 처리 방침</a></nav>
  <FeedbackDialog open={forgot} mode="alert" title="비밀번호 찾기" description="준비 중입니다." fallbackFocusRef={forgotButton} onClose={()=>setForgot(false)}/>
 </main>
}
