import {useEffect,useId,useRef} from 'react'
import GoogleMark from './GoogleMark'
import './google-auth-dialog.css'

export type GoogleAuthDialogState='waiting'|'blocked'|'error'
export default function GoogleAuthDialog({state,onCancel,onContinue,onRetry,disabled=false}:{state:GoogleAuthDialogState;onCancel:()=>void;onContinue:()=>void;onRetry:()=>void;disabled?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),id=useId()
 useEffect(()=>{
  const element=dialog.current,opener=document.activeElement
  element?.showModal()
  return()=>{if(element?.open)element.close();if(opener instanceof HTMLElement&&opener.isConnected&&!opener.matches(':disabled'))opener.focus({preventScroll:true})}
 },[])
 const waiting=state==='waiting'
 const title=waiting?'Google 로그인 중이에요':state==='blocked'?'로그인 창을 열지 못했어요':'로그인을 완료하지 못했어요'
 const description=waiting?'열린 Google 창에서 계정을 선택해 주세요.':state==='blocked'?'현재 화면에서 Google 로그인을 계속할 수 있어요.':'잠시 후 다시 시도해 주세요.'
 return <dialog ref={dialog} className="google-auth-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onCancel={event=>{event.preventDefault();if(!disabled)onCancel()}}>
  <div className="google-auth-dialog-mark"><GoogleMark/></div>
  <div aria-live="polite" aria-atomic="true"><h2 id={`${id}-title`}>{title}</h2><p id={`${id}-description`}>{description}</p></div>
  {waiting&&<span className="google-auth-dialog-spinner" role="status" aria-label="Google 인증 대기 중"/>}
  <div className="google-auth-dialog-actions">
   {!waiting&&<button type="button" className="primary-button" disabled={disabled} onClick={state==='blocked'?onContinue:onRetry}>{state==='blocked'?'현재 화면에서 계속':'다시 시도'}</button>}
   <button type="button" className="secondary-button" autoFocus disabled={disabled} onClick={onCancel}>취소</button>
  </div>
 </dialog>
}
