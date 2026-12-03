import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import FeedbackDialog from '../components/FeedbackDialog'

type Register = (key: symbol, dirty: boolean) => () => void
const Context = createContext<Register | null>(null)
const NavigationContext = createContext<((action: () => void) => void) | null>(null)
const navigateImmediately = (action: () => void) => action()
export function useConfirmNavigation() { return useContext(NavigationContext) ?? navigateImmediately }
const MARK = 'moneysheetBackGuard'

export function useUnsavedChanges(dirty: boolean) {
 const register=useContext(Context),key=useRef(Symbol())
 useLayoutEffect(()=>register?.(key.current,dirty),[register,dirty])
}

export function BackNavigation({children,root,busy,onHome}:{children:ReactNode;root:boolean;busy:boolean;onHome:()=>void}) {
 const dirty=useRef(new Set<symbol>())
 const replay=useRef(false),leaving=useRef(false)
 const current=useRef({root,busy,onHome})
 useLayoutEffect(()=>{current.current={root,busy,onHome}},[root,busy,onHome])
 const [leaveAction,setLeaveAction]=useState<(()=>void)|null>(null)
 const [exitOpen,setExitOpen]=useState(false),[notice,setNotice]=useState('')
 const hadPrevious=useRef(false)
 const register=useCallback<Register>((key,changed)=>{if(changed)dirty.current.add(key);else dirty.current.delete(key);return()=>{dirty.current.delete(key)}},[])
 const request=useCallback((action:()=>void)=>{
  if(dirty.current.size)setLeaveAction(()=>action)
  else action()
 },[])
 useEffect(()=>{
  const original=window.history.state
  hadPrevious.current=original?.[MARK]===true ? !!original.moneysheetHadPrevious : window.history.length>1
  if(original?.[MARK]!==true)window.history.pushState({...original,[MARK]:true,moneysheetHadPrevious:hadPrevious.current},'')
  const click=(event:MouseEvent)=>{
   if(replay.current || !(event.target instanceof Element))return
   const button=event.target.closest<HTMLButtonElement>('button')
   if(!button || button.disabled || button.closest('dialog'))return
   const back=button.getAttribute('aria-label')==='뒤로가기'
   if(back && button.closest('[data-back-preserves-input="true"]'))return
   const navigation=button.hasAttribute('data-discard-input') || back || button.closest('.bottom-nav, .date-strip, .category-direction-tabs') || (button.closest('form') && button.textContent?.trim()==='취소')
   if(!navigation || !dirty.current.size)return
   event.preventDefault();event.stopImmediatePropagation()
   request(()=>{if(!button.isConnected)return;replay.current=true;try{button.click()}finally{replay.current=false}})
  }
  const pop=()=>{
   if(leaving.current)return
   // Restore the one guard entry before handling Back; cancellation adds no new stack depth.
   window.history.pushState({...original,[MARK]:true,moneysheetHadPrevious:hadPrevious.current},'')
   if(current.current.busy)return
   const dialogs=document.querySelectorAll<HTMLDialogElement>('dialog[open]')
   const dialog=dialogs.item(dialogs.length-1)
   if(dialog){const cancel=new Event('cancel',{cancelable:true});if(dialog.dispatchEvent(cancel))dialog.close();return}
   const menu=document.querySelector<HTMLElement>('.app-settings-dropdown, .home-quick-options')
   if(menu){menu.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));return}
   const header=document.querySelector<HTMLButtonElement>('button[aria-label="뒤로가기"]')
   if(header){header.click();return}
   request(()=>{if(current.current.root)setExitOpen(true);else current.current.onHome()})
  }
  const unload=(event:BeforeUnloadEvent)=>{if(dirty.current.size && !leaving.current){event.preventDefault();event.returnValue=''}}
  document.addEventListener('click',click,true)
  window.addEventListener('popstate',pop);window.addEventListener('beforeunload',unload)
  return()=>{document.removeEventListener('click',click,true);window.removeEventListener('popstate',pop);window.removeEventListener('beforeunload',unload)}
 },[request])
 const value=useMemo(()=>register,[register])
 return <Context.Provider value={value}><NavigationContext.Provider value={request}>{children}
  {notice && <p className="exit-notice" role="status">{notice}</p>}
  <FeedbackDialog open={!!leaveAction} confirmDisabled={busy} mode="confirm" title="작성 중인 내용이 있어요" description="저장하지 않은 변경사항은 사라집니다. 나가시겠어요?" cancelLabel="계속 작성" confirmLabel="나가기" onClose={()=>setLeaveAction(null)} onConfirm={()=>leaveAction?.()}/>
  <FeedbackDialog open={exitOpen} confirmDisabled={busy} mode="confirm" title="Moneysheet를 정말 나가겠습니까?" description="" cancelLabel="계속 사용" confirmLabel="종료" onClose={()=>setExitOpen(false)} onConfirm={()=>{
   leaving.current=true
   if(hadPrevious.current)window.history.go(-2)
   else {window.close();leaving.current=false;setNotice('창이 닫히지 않으면 휴대폰의 홈 버튼이나 앱 전환 화면에서 닫아 주세요.')}
  }}/>
 </NavigationContext.Provider></Context.Provider>
}
