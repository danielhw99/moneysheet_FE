import {useState} from 'react'
import {useAuth} from './AuthProvider'
import GoogleAuthEntry from './GoogleAuthEntry'
export default function LoginChoiceScreen({onEmail,onSignup,onCancelSignupReady,onGoogleBusyChange}:{onGoogleBusyChange?:(busy:boolean)=>void;onCancelSignupReady?:(cancel:(()=>Promise<boolean>)|null)=>void;onEmail:()=>void;onSignup:()=>void}){
 const auth=useAuth(),[googleSignup,setGoogleSignup]=useState(false)
 return <main className="auth-screen login-choice-screen">
  {!googleSignup&&<h1>로그인</h1>}
  {auth.notice&&<p className="form-help" role="status">{auth.notice}</p>}
  {!googleSignup&&<button type="button" className="primary-button login-email-choice" disabled={auth.busy} onClick={onEmail}>메일주소로 로그인</button>}
  <GoogleAuthEntry onBusyChange={onGoogleBusyChange} onCancelSignupReady={onCancelSignupReady} rememberMe={true} onSignupModeChange={setGoogleSignup} buttonLabel="Google로 로그인"/>
  {!googleSignup&&<p className="signup-login-link">계정이 없으신가요? <button type="button" className="text-button" disabled={auth.busy} onClick={onSignup}>계정 등록</button></p>}
 </main>
}
