import {ApiError} from '../../api/httpClient'
import {useEffect,useRef,useState} from 'react'
import {googleApi,type GoogleApi,type AuthenticationMethods} from '../auth/googleApi'
import GoogleButton from '../auth/GoogleButton'
import {authErrorMessage,useAuth} from '../auth/AuthProvider'
export default function GoogleAccountPanel({onPasswordEnabled,api=googleApi,navigate=(url:string)=>window.location.assign(url)}:{onPasswordEnabled:(value:boolean|null)=>void;api?:GoogleApi;navigate?:(url:string)=>void}){
 const auth=useAuth(),[methods,setMethods]=useState<AuthenticationMethods|null>(null),[ready,setReady]=useState(false),[mode,setMode]=useState<'link'|'unlink'|null>(null),[password,setPassword]=useState(''),[agreed,setAgreed]=useState(false),[busy,setBusy]=useState(false),[failure,setFailure]=useState(''),[attempt,setAttempt]=useState(0)
 const working=useRef(false),active=useRef(true)
 useEffect(()=>{
  active.current=true;let current=true
  onPasswordEnabled(null);setMethods(null);setReady(false);setMode(null)
  void(async()=>{
   const status=await api.status();if(!current)return
   if(!status.enabled){setFailure('');onPasswordEnabled(true);return}
   const value=await api.methods();if(current){setMethods(value);onPasswordEnabled(value.passwordEnabled);setReady(status.status==='reauthenticated');setFailure('')}
  })().catch(()=>{if(current)setFailure('Google 계정 상태를 확인하지 못했어요.')})
  return()=>{current=false;active.current=false}
 },[api,onPasswordEnabled,attempt])
 const run=async(operation:()=>Promise<void>)=>{if(working.current||auth.busy)return;working.current=true;setBusy(true);setFailure('');try{await operation()}catch(error){if(active.current){if(methods&&!methods.passwordEnabled&&error instanceof ApiError&&error.status===401){setReady(false);setAgreed(false);setFailure('Google 확인이 만료됐거나 계정을 확인하지 못했어요. 다시 확인해 주세요.')}else setFailure(authErrorMessage(error))}}finally{working.current=false;if(active.current)setBusy(false)}}
 if(!methods)return failure?<p role="status">{failure} <button type="button" onClick={()=>setAttempt(n=>n+1)}>Google 계정 다시 확인</button></p>:null
 const blocked=busy||auth.busy
 return <section className="google-account settings-section" aria-label="로그인 방법" aria-busy={busy}>
  <h2>로그인 방법</h2><p className="form-help">{methods.googleLinked?`Google 연결됨 · ${methods.googleEmail}`:'이메일과 비밀번호로 로그인 중'}</p>
  {methods.passwordEnabled?<>
   <button className="secondary-button" type="button" disabled={blocked} onClick={()=>{setMode(methods.googleLinked?'unlink':'link');setFailure('');setPassword('')}}>{methods.googleLinked?'Google 연결 해제':'Google 계정 연결'}</button>
   {mode&&<form className="form-stack" onSubmit={event=>{event.preventDefault();if(!password||blocked)return;void run(async()=>{if(mode==='link')navigate(await api.start({purpose:'link',currentPassword:password}));else{await api.unlink(password);void auth.logout().catch(()=>auth.retry())}})}}>
    <label className="field"><span>연결 확인 비밀번호</span><input type="password" autoComplete="current-password" maxLength={128} disabled={blocked} value={password} onChange={event=>setPassword(event.target.value)}/></label>
    <p className="form-help">{mode==='link'?'본인 확인 후 Google 계정을 선택해 주세요.':'연결을 해제하면 모든 기기에서 로그아웃됩니다.'}</p>
    <button type="submit" className="primary-button" disabled={blocked||!password}>{mode==='link'?'확인 후 Google로 이동':'연결 해제 확인'}</button><button className="text-button" type="button" disabled={blocked} onClick={()=>{setMode(null);setPassword('')}}>취소</button>
   </form>}
  </>:<>
   <p className="form-help">Google로 가입한 계정입니다. 별도 비밀번호가 없으며 마지막 로그인 방법은 해제할 수 없어요.</p>
   {!ready?<GoogleButton disabled={blocked} onClick={()=>void run(async()=>navigate(await api.start({purpose:'reauth'})))}>회원 탈퇴를 위한 Google 확인</GoogleButton>:<>
    <p className="form-help">Google 확인이 완료됐어요. 탈퇴하면 계정과 예산·기록이 삭제되며 복구할 수 없습니다.</p>
    <label className="account-confirm"><input type="checkbox" checked={agreed} disabled={blocked} onChange={event=>setAgreed(event.target.checked)}/>모든 데이터 삭제에 동의합니다.</label>
    <button type="button" className="secondary-button account-delete" disabled={blocked||!agreed} onClick={()=>void run(async()=>{await api.deleteAccount();auth.completeAccountDeletion()})}>Google 계정 회원 탈퇴</button>
   </>}
  </>}
  {failure&&<p className="field-error" role="alert">{failure}</p>}
 </section>
}
