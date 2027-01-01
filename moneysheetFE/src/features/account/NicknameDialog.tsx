import ClearableInput from '../../components/ClearableInput'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { ApiError } from '../../api/httpClient'
import { useConfirmNavigation, useUnsavedChanges } from '../../navigation/BackNavigation'
import { authErrorMessage, useAuth } from '../auth/AuthProvider'

export default function NicknameDialog({close,triggerRef}:{close:()=>void;triggerRef:RefObject<HTMLButtonElement|null>}) {
 const auth=useAuth(),dialog=useRef<HTMLDialogElement>(null),saving=useRef(false)
 const [nickname,setNickname]=useState(auth.profile?.nickname ?? ''),[error,setError]=useState('')
 const confirm=useConfirmNavigation(),dirty=nickname!==(auth.profile?.nickname ?? '')
 useUnsavedChanges(dirty)
 const valid=Array.from(nickname.trim()).length>=1 && Array.from(nickname.trim()).length<=50
 useEffect(()=>{
  const element=dialog.current,opener=triggerRef.current
  element?.showModal()
  return()=>{if(element?.open)element.close();if(opener instanceof HTMLElement && opener.isConnected)opener.focus({preventScroll:true})}
 },[triggerRef])
 const cancel=()=>{if(!auth.busy && !saving.current)confirm(close)}
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault()
  if(!valid || auth.busy || saving.current)return
  saving.current=true;setError('')
  try{await auth.updateProfile({nickname:nickname.trim()});close()}
  catch(failure){setError(failure instanceof ApiError ? failure.fieldErrors.find(item=>item.field==='nickname')?.message ?? authErrorMessage(failure) : authErrorMessage(failure))}
  finally{saving.current=false}
 }
 return <dialog ref={dialog} className="guide-dialog account-dialog nickname-dialog" aria-labelledby="nickname-title" onCancel={event=>{event.preventDefault();cancel()}}>
  <h2 id="nickname-title">닉네임 수정</h2>
  <form autoComplete="off" className="nickname-form" onSubmit={submit} aria-busy={auth.busy} noValidate>
   <label className="field"><span>닉네임</span><ClearableInput autoFocus autoComplete="off" value={nickname} disabled={auth.busy} aria-invalid={!valid||!!error} aria-describedby="nickname-help" onChange={event=>{setNickname(event.target.value);setError('')}} onClear={()=>{setNickname('');setError('')}}/></label>
   <p id="nickname-help" className={error||!valid?'field-error':'form-help'} role={error?'alert':undefined}>{error || (!valid?'닉네임은 1~50자로 입력해 주세요.':'다른 사용자가 사용하지 않는 닉네임으로 설정해 주세요.')}</p>
   <button className="primary-button" disabled={!valid||auth.busy||nickname.trim()===auth.profile?.nickname}>닉네임 저장</button>
   <button className="secondary-button" type="button" disabled={auth.busy} onClick={cancel}>취소</button>
  </form>
 </dialog>
}
