import {useEffect,useId,useRef} from 'react'
import GoogleMark from './GoogleMark'
import './google-auth-dialog.css'

export type GoogleVerificationAccount={nickname:string;email:string}
export type GoogleAuthDialogState='waiting'|'blocked'|'error'|'ready'
export default function GoogleAuthDialog({state,onCancel,onContinue,onRetry,disabled=false,purpose='login',account}:{account?:GoogleVerificationAccount;purpose?:'login'|'reauth';state:GoogleAuthDialogState;onCancel:()=>void;onContinue:()=>void;onRetry:()=>void;disabled?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null),id=useId()
 useEffect(()=>{
  const element=dialog.current,opener=document.activeElement
  element?.showModal()
  return()=>{if(element?.open)element.close();if(opener instanceof HTMLElement&&opener.isConnected&&!opener.matches(':disabled'))opener.focus({preventScroll:true})}
 },[])
 const waiting=state==='waiting'
 const action=purpose==='reauth'?'본인 확인':'로그인'
 const title=state==='ready'?'Google 본인 확인':waiting?`Google ${action} 중이에요`:state==='blocked'?`${action} 창을 열지 못했어요`:`${action}을 완료하지 못했어요`
 const description=state==='ready'?'연결된 계정을 눌러 Google에서 본인 확인을 진행해 주세요.':waiting?'열린 Google 창에서 계정을 선택해 주세요.':state==='blocked'?`현재 화면에서 Google ${action}을 계속할 수 있어요.`:'잠시 후 다시 시도해 주세요.'
 return <dialog ref={dialog} className="google-auth-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onCancel={event=>{event.preventDefault();if(!disabled)onCancel()}}>
  <div className="google-auth-dialog-mark"><GoogleMark/></div>
  <div aria-live="polite" aria-atomic="true"><h2 id={`${id}-title`}>{title}</h2><p id={`${id}-description`}>{description}</p></div>
  {purpose==='reauth'&&account&&<button type="button" className="google-verification-account saved-choice" aria-label={`본인 확인할 Google 계정 ${account.email}`} disabled={disabled||state!=='ready'} onClick={onContinue}><span aria-hidden="true">{Array.from(account.nickname||account.email)[0]}</span><span><strong>{account.nickname}</strong><small>{account.email}</small></span></button>}
  {waiting&&<span className="google-auth-dialog-spinner" role="status" aria-label={purpose==='reauth'?'Google 본인 확인 대기 중':'Google 인증 대기 중'}/>}
  <div className="google-auth-dialog-actions">
   {!waiting&&state!=='ready'&&<button type="button" className="primary-button" disabled={disabled} onClick={state==='blocked'?onContinue:onRetry}>{state==='blocked'?'현재 화면에서 계속':'다시 시도'}</button>}
   <button type="button" className="secondary-button" autoFocus disabled={disabled} onClick={onCancel}>취소</button>
  </div>
 </dialog>
}
