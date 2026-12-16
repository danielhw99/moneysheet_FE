import {useEffect,useId,useRef,useState} from 'react'
import {authErrorMessage} from './AuthProvider'
import {googleIdentityApi,showGoogleIdentity,type GoogleIdentityApi,type IdentityStart} from './googleIdentity'
import {openGoogleLoginPopup,type GoogleLoginPopup} from './googleLoginPopup'
import {readAccounts,forgetAccount} from './googleAccounts'
import GoogleMark from './GoogleMark'
import './google-auth-dialog.css'

export default function GoogleIdentityDialog({rememberMe,onComplete,onClose,onFallback,api=googleIdentityApi}:{rememberMe:boolean;onComplete:(save:boolean)=>void;onClose:()=>void;onFallback:(popup:GoogleLoginPopup|null,save:boolean)=>void;api?:GoogleIdentityApi}){
 const dialog=useRef<HTMLDialogElement>(null),promptHost=useRef<HTMLDivElement>(null),buttonHost=useRef<HTMLDivElement>(null),id=useId()
 const [phase,setPhase]=useState<'loading'|'ready'|'submitting'|'cancelling'|'error'>('loading'),[failure,setFailure]=useState(''),[skipped,setSkipped]=useState(false)
 const [accounts,setAccounts]=useState(readAccounts)
 const [choosing,setChoosing]=useState(accounts.length>0)
 const [hint,setHint]=useState<string>()
 const save=useRef(false)
 const preparation=useRef<{api:GoogleIdentityApi;rememberMe:boolean;promise:Promise<IdentityStart>}|null>(null)
 const challenge=useRef<IdentityStart|null>(null),release=useRef<(()=>void)|null>(null),active=useRef(false),working=useRef(false),finished=useRef(false)
 useEffect(()=>{
  active.current=true;const opener=document.activeElement;dialog.current?.showModal()
  if(choosing)return ()=>{
   active.current=false
   dialog.current?.close()
   if(opener instanceof HTMLElement)opener.focus({preventScroll:true})
  }
  let disposed=false,owned:IdentityStart|null=null
  const prior=preparation.current
  const promise=prior?.api===api&&prior.rememberMe===rememberMe?prior.promise:api.start(rememberMe)
  preparation.current={api,rememberMe,promise}
  void(async()=>{
   try{
    const start=await promise
    if(disposed){if(!active.current||preparation.current?.promise!==promise)void api.cancel(start.attemptId).catch(()=>{});return}
    owned=start;challenge.current=start
    const cancel=await showGoogleIdentity(start,promptHost.current!,buttonHost.current!,value=>void submit(value),()=>{if(active.current)setSkipped(true)},()=>!disposed,hint)
    if(disposed){cancel();return}release.current=cancel;if(!working.current&&!finished.current)setPhase('ready')
   }catch(error){if(!disposed){setFailure(authErrorMessage(error));setPhase('error')}}
  })()
  async function submit(value:string){
   if(!active.current||working.current||!challenge.current)return
   working.current=true;setPhase('submitting');setFailure('')
   try{await api.credential(challenge.current.attemptId,value);if(active.current){finished.current=true;release.current?.();onComplete(save.current)}}
   catch(error){if(active.current){setFailure(authErrorMessage(error));setPhase('error')}}
   finally{working.current=false}
  }
  return()=>{disposed=true;active.current=false;release.current?.();if(!finished.current&&owned)void api.cancel(owned.attemptId).catch(()=>{});if(dialog.current?.open)dialog.current.close();if(opener instanceof HTMLElement&&opener.isConnected&&!opener.matches(':disabled'))opener.focus({preventScroll:true})}
 },[api,rememberMe,choosing,hint])
 const blocked=!choosing&&(phase==='loading'||phase==='submitting'||phase==='cancelling')
 const cancel=async(fallback:boolean)=>{
  if(choosing){onClose();return}
  if(blocked||working.current)return
  // Reserve the fallback window while the click still has browser user activation.
  const popup=fallback?openGoogleLoginPopup():null
  working.current=true;setPhase('cancelling');release.current?.()
  try{if(challenge.current)await api.cancel(challenge.current.attemptId);if(!active.current){popup?.cancel();return}finished.current=true;if(fallback)onFallback(popup,save.current);else onClose()}
  catch(error){popup?.cancel();if(active.current){setFailure(authErrorMessage(error));setPhase('error')}}
  finally{working.current=false}
 }
 return <dialog ref={dialog} className="google-auth-dialog google-identity-dialog" aria-labelledby={`${id}-title`} onCancel={event=>{event.preventDefault();void cancel(false)}}>
  <div className="google-auth-dialog-mark"><GoogleMark/></div>
  <h2 id={`${id}-title`}>{choosing?'머니시트에 사용할 계정 선택':'Google 계정으로 계속하기'}</h2>
  {choosing?<div className="saved-accounts">
   <p>이 브라우저에 저장한 계정</p>
   {accounts.map(account=><div className="saved-row" key={account.id}>
    <button type="button" className="saved-choice" onClick={()=>{setHint(account.email);setChoosing(false)}}>
     <span aria-hidden="true">{Array.from(account.nickname||account.email)[0]}</span>
     <span><strong>{account.nickname}</strong><small>{account.email}</small></span>
    </button>
    <button type="button" className="saved-remove" aria-label={account.email+' 목록에서 삭제'} onClick={()=>{
     if(!forgetAccount(account.id)){setFailure('목록에서 삭제하지 못했어요.');return}
     const remaining=readAccounts()
     setAccounts(remaining);setFailure('')
     if(!remaining.length)setChoosing(false)
    }}>×</button>
   </div>)}
   <button type="button" className="saved-other" onClick={()=>setChoosing(false)}>다른 Google 계정 사용</button>
  </div>:<>
  {hint&&<p className="selected-google">{hint}</p>}
  <p role="status">{phase==='loading'?'Google 계정 선택창을 준비하고 있어요.':phase==='submitting'?'Google 계정을 확인하고 있어요.':phase==='cancelling'?'인증 요청을 정리하고 있어요.':skipped?'아래 Google 버튼에서 계정을 선택해 주세요.':'머니시트에서 사용할 Google 계정을 선택해 주세요.'}</p>
  <div ref={promptHost} id={`${id}-prompt`}/>
  <div ref={buttonHost} className="google-identity-button" hidden={phase!=='ready'}/>
  {!hint&&(phase==='ready'||phase==='error')&&<label className="saved-opt"><input type="checkbox" defaultChecked={save.current} onChange={e=>{save.current=e.target.checked}}/>이 브라우저에 닉네임과 Google 이메일 저장</label>}
  </>}
  {failure&&<p role="alert" className="field-error">{failure}</p>}
  <div className="google-auth-dialog-actions">{!choosing&&<button type="button" className="secondary-button" disabled={blocked} onClick={()=>void cancel(true)}>다른 방식으로 Google 로그인</button>}<button type="button" className="secondary-button" disabled={blocked} onClick={()=>void cancel(false)}>취소</button></div>
 </dialog>
}
