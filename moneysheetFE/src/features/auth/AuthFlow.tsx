import {BackNavigation,useRequestExit,useUnsavedChanges} from '../../navigation/BackNavigation'
import {useCallback,useRef,useState} from 'react'
import Icon from '../../components/Icon'
import {clearGoogleSignupConsent} from './googleSignupConsent'
import {useTheme} from '../../theme/theme'
import {useAuth} from './AuthProvider'
import EmailLoginScreen from './EmailLoginScreen'
import PasswordResetScreen from './PasswordResetScreen'
import LoginChoiceScreen from './LoginChoiceScreen'
import EmailSignupScreen,{emptyEmailSignupDraft} from './EmailSignupScreen'
import SignupProfileScreen from './SignupProfileScreen'
import SignupConsentDialog,{type SignupConsent} from './SignupConsentDialog'

type EntryScreen='start'|'login'|'email-login'|'password-reset'|'signup'|'profile'
export default function AuthFlow(){
 const auth=useAuth(),[googleBusy,setGoogleBusy]=useState(false),[resetBusy,setResetBusy]=useState(false)
 const cancel=useRef<(()=>Promise<boolean>)|null>(null)
 const registerCancel=useCallback((action:(()=>Promise<boolean>)|null)=>{cancel.current=action},[])
 return <BackNavigation root busy={auth.busy||googleBusy||resetBusy} onHome={()=>{}} beforeExit={async()=>{
  if(cancel.current&&!await cancel.current())return false
  clearGoogleSignupConsent();return true
 }}><AuthEntry resetBusy={resetBusy} onResetBusyChange={setResetBusy} googleBusy={googleBusy} onGoogleBusyChange={setGoogleBusy} registerCancel={registerCancel} beforeBack={async()=>!cancel.current||await cancel.current()}/></BackNavigation>
}
function AuthEntry({resetBusy,onResetBusyChange,googleBusy,onGoogleBusyChange,registerCancel,beforeBack}:{resetBusy:boolean;onResetBusyChange:(value:boolean)=>void;beforeBack:()=>Promise<boolean>;googleBusy:boolean;onGoogleBusyChange:(value:boolean)=>void;registerCancel:(action:(()=>Promise<boolean>)|null)=>void}){
 const auth=useAuth(),theme=useTheme(),requestExit=useRequestExit()
 const [screen,setScreen]=useState<EntryScreen>(()=>{
  const callback=new URLSearchParams(window.location.search).get('google')
  return callback==='login'||callback==='account'?'login':auth.notice?'email-login':'start'
 })
 const [loginRevision,setLoginRevision]=useState(0)
 const [resetEmail,setResetEmail]=useState('')
 const resetBack=useRef<(()=>boolean)|null>(null)
 const registerResetBack=useCallback((action:(()=>boolean)|null)=>{resetBack.current=action},[])
 const [nickname,setNickname]=useState(''),[file,setFile]=useState<File|null>(null)
 const [draft,setDraft]=useState(emptyEmailSignupDraft),[verificationRevision,setVerificationRevision]=useState(0)
 useUnsavedChanges((screen==='signup'||screen==='profile') && !!(draft.email || draft.password || draft.confirmation || draft.verificationToken || nickname || file),true)
 const consentOpener=useRef<HTMLElement|null>(null),back=useRef<HTMLButtonElement>(null)
 const [consentOpen,setConsentOpen]=useState(false),[consent,setConsent]=useState<SignupConsent>()
 const go=(next:EntryScreen,opener?:HTMLElement)=>{if(auth.busy)return;if(next==='signup'&&screen==='profile'){setDraft(previous=>({...previous,verificationToken:'',verificationExpiresAt:''}));setVerificationRevision(value=>value+1);setScreen('signup');return}if(next==='signup'){clearGoogleSignupConsent();setConsent(undefined);consentOpener.current=opener??(document.activeElement instanceof HTMLButtonElement?document.activeElement:back.current);setConsentOpen(true);return}clearGoogleSignupConsent();setConsent(undefined);setScreen(next)}
 const [returning,setReturning]=useState(false),[backFailure,setBackFailure]=useState('')
 const returnToEntry=async()=>{
  if(auth.busy||googleBusy||resetBusy||returning)return
  if(screen==='profile'){requestExit();return}
  if(screen==='password-reset'&&resetBack.current?.())return
  setReturning(true);setBackFailure('')
  try{
   if(!await beforeBack())return
   const url=new URL(window.location.href);url.searchParams.delete('google');history.replaceState(history.state,'',url)
   go(screen==='password-reset'?'email-login':screen==='email-login'?'login':'start')
  }catch{setBackFailure('가입 상태를 정리하지 못했어요. 다시 시도해 주세요.')}
  finally{setReturning(false)}
 }
 const consentDialog=consentOpen?<SignupConsentDialog returnFocusRef={consentOpener} disabled={auth.busy} onClose={()=>setConsentOpen(false)} onContinue={value=>{if(auth.busy)return;setConsent(value);setConsentOpen(false);setScreen('signup')}}/>:null
 if(screen==='start')return <><main className="auth-screen auth-start" aria-label="머니시트 시작">
  <div className="auth-start-brand"><h1 className="auth-brand"><img src={import.meta.env.BASE_URL+`brand/moneysheet-logo${theme==='dark'?'-dark':''}.svg`} alt="머니시트 Moneysheet" width="1200" height="360"/></h1></div>
  <div className="auth-start-actions">
   <button type="button" className="secondary-button" disabled={auth.busy} onClick={event=>go('signup',event.currentTarget)}>회원가입</button>
   <button type="button" className="primary-button" disabled={auth.busy} onClick={()=>go('login')}>로그인</button>
  </div>
 </main>{consentDialog}</>
 return <div className="auth-entry" data-auth-view={screen}>
  <button ref={back} type="button" className="icon-button auth-entry-back" aria-label="뒤로가기" disabled={auth.busy||googleBusy||resetBusy||returning} onClick={()=>void returnToEntry()}><Icon name="back"/></button>
  {(screen==='signup'||screen==='profile')&&<div className="auth-signup-step" hidden={screen!=='signup'}><EmailSignupScreen consent={consent} onCancelSignupReady={registerCancel} onGoogleBusyChange={onGoogleBusyChange} draft={draft} onChange={setDraft} verificationRevision={verificationRevision} onNext={()=>setScreen('profile')} onLogin={()=>go('login')}/></div>}
  {screen==='profile'&&<SignupProfileScreen draft={draft} consent={consent} nickname={nickname} setNickname={setNickname} file={file} setFile={setFile} onReverify={()=>go('signup')} onLogin={()=>{setDraft(emptyEmailSignupDraft);setFile(null);setScreen('email-login')}}/>}
  {screen==='login'&&<LoginChoiceScreen onCancelSignupReady={registerCancel} onGoogleBusyChange={onGoogleBusyChange} onEmail={()=>go('email-login')} onSignup={()=>go('signup')}/>}
  {(screen==='email-login'||screen==='password-reset')&&<div className="auth-signup-step" hidden={screen!=='email-login'}><EmailLoginScreen key={loginRevision} onSignup={()=>go('signup')} onForgot={email=>{if(auth.busy)return;setResetEmail(email);setScreen('password-reset')}}/></div>}
  {screen==='password-reset'&&<PasswordResetScreen email={resetEmail} onEmailChange={setResetEmail} onBusyChange={onResetBusyChange} registerBack={registerResetBack} onLogin={()=>{setLoginRevision(value=>value+1);setResetEmail('');setScreen('email-login')}}/>}
  {backFailure&&<p role="alert" className="field-error">{backFailure}</p>}
  {consentDialog}
 </div>
}
