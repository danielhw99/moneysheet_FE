import {useAccountPolicy} from './useAccountPolicy'
import AccountPolicyNotice from './AccountPolicyNotice'

import {useEffect,useId,useRef,useState} from 'react'
import {authErrorMessage,useAuth} from '../auth/AuthProvider'
import {ApiError} from '../../api/httpClient'
import FeedbackDialog from '../../components/FeedbackDialog'

export default function MyAccountMenu(){
 const auth=useAuth(),[open,setOpen]=useState(false),[deletionOwner,setDeletionOwner]=useState<string|null>(null)
 const policy=useAccountPolicy()
 const deleting=deletionOwner!==null
 const host=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),id=useId()
 const [confirmLogout,setConfirmLogout]=useState<'current'|'all'|null>(null)
 const [checkSession,setCheckSession]=useState(false)
 const [logoutOwner,setLogoutOwner]=useState<string|null>(null)
 const logout=async()=>{
  try{if(confirmLogout==='all'){
   if(!logoutOwner||logoutOwner!==auth.profile?.id)throw new ApiError(409,'SESSION_CHANGED','계정이 변경됐어요.')
   await auth.logoutAll(logoutOwner)
  }else await auth.logout()}
  catch(error){setCheckSession(error instanceof ApiError&&error.status===401);throw new Error(authErrorMessage(error))}
 }
 const wasDeleting=useRef(false)
 useEffect(()=>{
  if(wasDeleting.current&&!deleting)trigger.current?.focus()
  wasDeleting.current=deleting
 },[deleting])
 const openMenu=()=>{setDeletionOwner(null);setOpen(true);void policy.refresh()}
 const close=()=>{setOpen(false);trigger.current?.focus()}
 useEffect(()=>{
  if(!open)return
  host.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!host.current?.contains(event.target))setOpen(false)}
  document.addEventListener('pointerdown',outside)
  return()=>document.removeEventListener('pointerdown',outside)
 },[open])
 return <div className="my-account-actions" ref={host}>
  <button ref={trigger} type="button" className="icon-button" aria-label="계정 메뉴" aria-haspopup="menu" aria-expanded={open} aria-controls={open?id:undefined} disabled={auth.busy} onClick={open?close:openMenu} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();openMenu()}}}>
   <svg className="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>
  </button>
  {open&&<div id={id} role="menu" aria-label="계정 작업" className="my-account-menu" onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return}
   const buttons=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'))
   const position=buttons.indexOf(document.activeElement as HTMLButtonElement)
   if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
    event.preventDefault()
    const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(position+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length
    buttons[next]?.focus()
   }
   if(event.key==='Tab')setOpen(false)
  }}>
   <button type="button" role="menuitem" disabled={auth.busy} onClick={()=>{close();setCheckSession(false);setConfirmLogout('current')}}>로그아웃</button>
   <button type="button" role="menuitem" disabled={auth.busy} onClick={()=>{close();setCheckSession(false);setLogoutOwner(auth.profile?.id??null);setConfirmLogout('all')}}>모든 기기에서 로그아웃</button>
   <button type="button" role="menuitem" className="account-delete" aria-describedby={policy.error||policy.protectedAccount?id+'-policy':undefined} disabled={auth.busy||policy.loading||!policy.allowed} onClick={()=>{setOpen(false);setDeletionOwner(auth.profile?.id??null)}}>탈퇴 및 계정 삭제</button>
   <div role="none"><AccountPolicyNotice policy={policy} id={id+'-policy'} menu/></div>
  </div>}
  <FeedbackDialog open={confirmLogout!==null} mode="confirm" title={confirmLogout==='all'?'모든 기기에서 로그아웃 하시겠습니까?':'정말로 로그아웃 하시겠습니까?'} description={confirmLogout==='all'?'현재 기기를 포함한 모든 기기에서 로그아웃됩니다.':''} cancelLabel="취소" confirmLabel={confirmLogout==='all'?'모든 기기 로그아웃':'로그아웃'} confirmDisabled={auth.busy||(confirmLogout==='all'&&logoutOwner!==auth.profile?.id)} fallbackFocusRef={trigger} onClose={()=>setConfirmLogout(null)} onConfirm={logout}>
   {checkSession&&<button type="button" className="secondary-button" disabled={auth.busy} onClick={auth.retry}>로그인 상태 다시 확인</button>}
  </FeedbackDialog>
  <FeedbackDialog open={deleting} mode="confirm" title="회원 탈퇴" description="탈퇴하시겠습니까?"
   danger confirmLabel="회원 탈퇴" cancelLabel="취소" fallbackFocusRef={trigger}
   confirmDisabled={auth.busy||policy.loading||!policy.allowed||deletionOwner!==auth.profile?.id}
   onClose={()=>setDeletionOwner(null)}
   onConfirm={async()=>{
    if(!deletionOwner||deletionOwner!==auth.profile?.id||policy.loading||!policy.allowed)return
    try{await auth.deleteAccount({expectedUserId:deletionOwner})}
    catch(error){
     policy.handleError(error)
     if(error instanceof ApiError&&error.status===409)throw new Error('계정이 변경됐어요. 새로고침 후 확인해 주세요.')
     throw new Error(authErrorMessage(error))
    }
   }}><AccountPolicyNotice policy={policy}/></FeedbackDialog>
 </div>
}
