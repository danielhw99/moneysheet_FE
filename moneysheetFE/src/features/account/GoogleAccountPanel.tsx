import {useGoogleAccountPopup} from './useGoogleAccountPopup'
import {forgetAccount,saveAccount,accountListRevision} from '../auth/googleAccounts'
import ClearableInput from '../../components/ClearableInput'
import {ApiError} from '../../api/httpClient'
import {useEffect,useRef,useState,type ReactNode,type RefObject} from 'react'
import Icon from '../../components/Icon'
import {googleApi,type GoogleApi,type AuthenticationMethods} from '../auth/googleApi'
import GoogleMark from '../auth/GoogleMark'
import {authErrorMessage,useAuth} from '../auth/AuthProvider'
function GoogleDialog({title,blocked,close,trigger,children,compact=false,actions}:{actions?:ReactNode;compact?:boolean;title:string;blocked:boolean;close:()=>void;trigger:RefObject<HTMLElement|null>;children:ReactNode}){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const element=dialog.current;const opener=trigger.current;element?.showModal();return()=>{if(element?.open)element.close();if(opener?.isConnected&&!opener.matches(':disabled'))opener.focus({preventScroll:true})}},[trigger])
 return <dialog ref={dialog} className={`guide-dialog account-dialog google-account-dialog ${compact?'google-deletion-confirm':''}`} aria-label={title} onCancel={event=>{event.preventDefault();if(!blocked)close()}}><h2>{title}</h2>{children}{!compact&&(actions?<div className="google-deletion-actions"><button type="button" className="google-deletion-cancel" disabled={blocked} onClick={close}>닫기</button>{actions}</div>:<button type="button" className="secondary-button" disabled={blocked} onClick={close}>닫기</button>)}</dialog>
}
export default function GoogleAccountPanel({onPasswordEnabled,api=googleApi,navigate,deletionOnly=false,onClose}:{deletionOnly?:boolean;onClose?:()=>void;onPasswordEnabled:(value:boolean|null)=>void;api?:GoogleApi;navigate?:(url:string)=>void}){
 const auth=useAuth(),[methods,setMethods]=useState<AuthenticationMethods|null>(null),[ready,setReady]=useState(false),[mode,setMode]=useState<'details'|'link'|'unlink'|'deletion'|null>(null),[password,setPassword]=useState(''),[agreed,setAgreed]=useState(false),[busy,setBusy]=useState(false),[failure,setFailure]=useState(''),[attempt,setAttempt]=useState(0),[enabled,setEnabled]=useState<boolean|null>(null)
 const latest=useRef(auth);latest.current=auth
 const mounted=useRef(false)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 const working=useRef(false),active=useRef(true),trigger=useRef<HTMLElement|null>(null)
 useEffect(()=>{
  active.current=true;let current=true
  onPasswordEnabled(null);setMethods(null);setEnabled(null);setReady(false);setMode(null)
  void(async()=>{
   const status=await api.status();if(!current)return
   setEnabled(status.enabled)
   if(!status.enabled){setFailure('');onPasswordEnabled(true);return}
   const value=await api.methods();if(current){if(value.userId!==undefined&&value.userId!==latest.current.profile?.id)throw new ApiError(409,'CONFLICT','계정 정보가 변경됐어요. 다시 확인해 주세요.');setMethods(value);onPasswordEnabled(value.passwordEnabled);setReady(status.status==='reauthenticated');if((deletionOnly||status.status==='reauthenticated')&&!value.passwordEnabled)setMode('deletion');setFailure('')}
  })().catch(()=>{if(current)setFailure('Google 계정 상태를 확인하지 못했어요.')})
  return()=>{current=false;active.current=false}
 },[api,onPasswordEnabled,attempt,deletionOnly])
 const run=async(operation:()=>Promise<void>)=>{if(working.current||auth.busy)return;working.current=true;setBusy(true);setFailure('');try{await operation()}catch(error){if(active.current){if(methods&&!methods.passwordEnabled&&error instanceof ApiError&&error.status===401){setReady(false);setAgreed(false);setFailure('Google 확인이 만료됐거나 계정을 확인하지 못했어요. 다시 확인해 주세요.')}else setFailure(authErrorMessage(error))}}finally{working.current=false;if(active.current)setBusy(false)}}
 const popup=useGoogleAccountPopup(api,async purpose=>{
  const owner=auth.sessionKey,profile=auth.profile,listRevision=accountListRevision()
  const current=()=>mounted.current&&latest.current.sessionKey===owner&&latest.current.profile?.id===profile?.id
  if(!current())return
  if(purpose==='link'){
   const value=await api.methods()
   if(!current())return
   if(!value.googleLinked)throw new ApiError(409,'CONFLICT','Google 연결을 확인하지 못했어요.')
   if(profile&&value.userId===profile.id&&value.googleEmail)saveAccount({id:profile.id,nickname:profile.nickname,email:value.googleEmail},listRevision)
  }
  setAttempt(n=>n+1)
 },navigate,auth.sessionKey,auth.profile?.id,auth.profile&&methods?.userId===auth.profile.id&&methods.googleLinked&&methods.googleEmail?{nickname:auth.profile.nickname,email:methods.googleEmail}:undefined)
 const blocked=busy||auth.busy||popup.busy
 const open=(next:NonNullable<typeof mode>,element:HTMLElement)=>{if(blocked)return;trigger.current=element;setMode(next);setFailure('');setPassword('');setAgreed(false)}
 const close=()=>{if(blocked)return;const finish=()=>{setMode(null);setReady(false);setPassword('');setAgreed(false);if(deletionOnly)onClose?.()};if(mode==='deletion')void run(async()=>{await api.cancel();const url=new URL(window.location.href);url.searchParams.delete('google');history.replaceState(history.state,'',url);finish()});else finish()}
 if(enabled===false)return null
 if(!methods)return failure?<div className="account-method-status" role="status">{failure} <button type="button" disabled={blocked} onClick={()=>setAttempt(n=>n+1)}>Google 계정 다시 확인</button>{deletionOnly&&<button type="button" onClick={onClose}>닫기</button>}</div>:null
 const passwordValid=Array.from(password).length>=1&&Array.from(password).length<=128
 return <section className="google-account account-google-row" aria-label="로그인 방법" aria-busy={busy}>
  {!deletionOnly&&<button type="button" className="account-method-row" aria-label={methods.googleLinked?'Google 연결 정보':'Google 계정 연결'} disabled={blocked} onClick={event=>open(methods.googleLinked?'details':'link',event.currentTarget)}><GoogleMark/><span>Google</span><span className="account-method-value">{methods.googleLinked?(auth.profile?.nickname??'연결됨'):'연결하기'}</span><Icon name="chevron"/></button>}
  {mode&&<GoogleDialog compact={mode==='deletion'&&!methods.passwordEnabled&&!ready} title={mode==='deletion'?'회원 탈퇴':mode==='link'?'Google 계정 연결':mode==='unlink'?'Google 연결 해제':'Google 연결 정보'} blocked={blocked} close={close} trigger={trigger} actions={mode==='deletion'&&!methods.passwordEnabled&&ready?<button type="button" className="secondary-button account-delete" disabled={blocked||!agreed} onClick={()=>void run(async()=>{await api.deleteAccount();auth.completeAccountDeletion()})}>Google 계정 회원 탈퇴</button>:undefined}>
   {mode==='details'&&<><p className="form-help">{methods.googleEmail}</p>
    {methods.passwordEnabled?<button type="button" className="secondary-button" disabled={blocked} onClick={()=>{setMode('unlink');setPassword('')}}>Google 연결 해제</button>:<p className="form-help">Google로 가입한 계정입니다. 별도 비밀번호가 없으며 마지막 로그인 방법은 해제할 수 없어요.</p>}</>}
   {(mode==='link'||mode==='unlink')&&methods.passwordEnabled&&<form className="form-stack" onSubmit={event=>{event.preventDefault();if(!passwordValid||blocked)return;void run(async()=>{if(mode==='link')await popup.authorize({purpose:'link',currentPassword:password});else{await api.unlink(password);const cleaned=!auth.profile||forgetAccount(auth.profile.id);await auth.logout(cleaned?undefined:'Google 연결을 해제했어요. 저장 계정 정리를 마치지 못했어요. 계정 목록을 다시 열면 정리를 재시도합니다.').catch(()=>auth.retry())}})}}>
    <label className="field"><span>연결 확인 비밀번호</span><ClearableInput type="password" autoFocus={mode==='unlink'} autoComplete="current-password" maxLength={256} disabled={blocked} value={password} onChange={event=>setPassword(event.target.value)} onClear={()=>setPassword('')}/></label>
    <p className="form-help">{mode==='link'?'본인 확인 후 Google 계정을 선택해 주세요.':'연결을 해제하면 모든 기기에서 로그아웃됩니다.'}</p>
    <button type="submit" className="primary-button" disabled={blocked||!passwordValid}>{mode==='link'?'확인 후 Google로 이동':'연결 해제 확인'}</button>
   </form>}
   {mode==='deletion'&&!methods.passwordEnabled&&(!ready?<><p className="google-deletion-question">정말로 탈퇴하시겠습니까?</p><div className="google-deletion-actions"><button type="button" className="google-deletion-cancel" disabled={blocked} onClick={close}>취소</button><button type="button" className="google-deletion-submit" disabled={blocked} onClick={()=>void run(async()=>await popup.authorize({purpose:'reauth'}))}>회원 탈퇴</button></div></>:<>
    <p className="form-help">Google 확인이 완료됐어요. 탈퇴하면 계정과 예산·기록이 삭제되며 복구할 수 없습니다.</p>
    <label className="account-confirm"><input type="checkbox" checked={agreed} disabled={blocked} onChange={event=>setAgreed(event.target.checked)}/>모든 데이터 삭제에 동의합니다.</label>
   </>)}
   {popup.dialog}
  {(failure||popup.failure)&&<p className="field-error" role="alert">{failure||popup.failure}</p>}
  </GoogleDialog>}
 </section>
}
