import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import FeedbackDialog from '../components/FeedbackDialog'
import {DataRefreshGuard} from '../data/DataRefreshGuard'

type Register = (key: symbol, dirty: boolean, exitOnly?: boolean) => () => void
const Context = createContext<Register | null>(null)
const NavigationContext = createContext<((action: () => void) => void) | null>(null)
const navigateImmediately = (action: () => void) => action()
export function useConfirmNavigation() { return useContext(NavigationContext) ?? navigateImmediately }
const ExitContext = createContext<(() => void) | null>(null)
export function useRequestExit() { return useContext(ExitContext) ?? (() => {}) }
const MARK = 'moneysheetBackGuard'
type NativeCloseWatcher = EventTarget & {destroy:()=>void}
type CloseSupport = {CloseWatcher?:new()=>NativeCloseWatcher}
const installed=()=>window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: fullscreen)').matches


export function useUnsavedChanges(dirty: boolean, exitOnly = false) {
 const register=useContext(Context),guardRefresh=useContext(DataRefreshGuard),key=useRef(Symbol())
 useLayoutEffect(()=>guardRefresh?.(key.current,dirty),[guardRefresh,dirty])
 useLayoutEffect(()=>register?.(key.current,dirty,exitOnly),[register,dirty,exitOnly])
}

export function BackNavigation({children,root,busy,onHome,beforeExit}:{children:ReactNode;root:boolean;busy:boolean;onHome:()=>void;beforeExit?:()=>Promise<boolean>}) {
 const dirty=useRef(new Set<symbol>()),exitDirty=useRef(new Set<symbol>())
 const replay=useRef(false),leaving=useRef(false)
 const current=useRef({root,busy,onHome})
 useLayoutEffect(()=>{current.current={root,busy,onHome}},[root,busy,onHome])
 const [leaveAction,setLeaveAction]=useState<(()=>void)|null>(null)
 const [exitOpen,setExitOpen]=useState(false),[notice,setNotice]=useState('')
 const hadPrevious=useRef(false),native=useRef(false)
 const watcher=useRef<NativeCloseWatcher|null>(null),resumeNative=useRef<(()=>void)|null>(null)
 const exitTimer=useRef<number|undefined>(undefined)
 const register=useCallback<Register>((key,changed,exitOnly)=>{
  const entries=exitOnly ? exitDirty.current : dirty.current
  if(changed)entries.add(key);else entries.delete(key)
  return()=>{entries.delete(key)}
 },[])
 const request=useCallback((action:()=>void)=>{
  if(dirty.current.size)setLeaveAction(()=>action)
  else action()
 },[])
 useEffect(()=>{
  let active=true
  const original=window.history.state
  hadPrevious.current=original?.[MARK]===true ? !!original.moneysheetHadPrevious : window.history.length>1
  const Watcher=(window as Window & CloseSupport).CloseWatcher
  native.current=!!Watcher && !!installed()
  const ensureGuard=()=>{
   if(window.history.state?.[MARK]!==true)window.history.pushState({...window.history.state,[MARK]:true,moneysheetHadPrevious:hadPrevious.current},'')
  }
  if(!native.current)ensureGuard()
  // Resume protection before any new edit or action after a refused close.
  const resume=()=>{
   if(!leaving.current)return
   leaving.current=false
   window.clearTimeout(exitTimer.current)
   setNotice('')
   resumeNative.current?.()
  }
  const click=(event:MouseEvent)=>{
   resume()
   if(replay.current || !(event.target instanceof Element))return
   const button=event.target.closest<HTMLButtonElement>('button')
   if(!button || button.disabled || button.closest('dialog'))return
   const back=button.getAttribute('aria-label')==='뒤로가기'||button.hasAttribute('data-back-navigation')
   if(back && button.closest('[data-back-preserves-input="true"]'))return
   const navigation=button.hasAttribute('data-discard-input') || back || button.closest('.bottom-nav, .date-strip, .category-direction-tabs') || (button.closest('form') && button.textContent?.trim()==='취소')
   if(!navigation || !dirty.current.size)return
   event.preventDefault();event.stopImmediatePropagation()
   request(()=>{if(!button.isConnected)return;replay.current=true;try{button.click()}finally{replay.current=false}})
  }
  const pop=()=>{
   if(leaving.current)return
   // Restore the one guard entry before handling Back; cancellation adds no new stack depth.
   if(!native.current)ensureGuard()
   if(current.current.busy)return
   const dialogs=document.querySelectorAll<HTMLDialogElement>('dialog[open]')
   const dialog=dialogs.item(dialogs.length-1)
   if(dialog){const cancel=new Event('cancel',{cancelable:true});if(dialog.dispatchEvent(cancel))dialog.close();return}
   // Android system Back must never simulate an in-app header click.
   if(/Android/i.test(navigator.userAgent)){setExitOpen(true);return}
   const menu=document.querySelector<HTMLElement>('.app-settings-dropdown, .home-quick-options, .my-account-menu')
   if(menu){menu.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));return}
   const header=Array.from(document.querySelectorAll<HTMLButtonElement>('button[aria-label="뒤로가기"], button[data-back-navigation]')).find(button=>!button.closest('[hidden], [inert]'))
   if(header){header.click();return}
   request(()=>{if(current.current.root)setExitOpen(true);else current.current.onHome()})
  }
  const unload=(event:BeforeUnloadEvent)=>{if((dirty.current.size || exitDirty.current.size) && !leaving.current){event.preventDefault();event.returnValue=''}}
  // Native Android Back signals do not need a synthetic history entry.
  // A native dialog owns its own close signal; suspend ours while any dialog is open.
  const arm=()=>{
   if(!active)return
   if(!native.current){if(!leaving.current)ensureGuard();return}
   if(!Watcher)return
   if(leaving.current || document.querySelector('dialog[open]')){watcher.current?.destroy();watcher.current=null;return}
   if(watcher.current)return
   const next=new Watcher();watcher.current=next
   next.addEventListener('close',()=>{
    watcher.current=null
    if(!leaving.current){pop();queueMicrotask(arm)}
   },{once:true})
  }
  const observer=new MutationObserver(arm)
  if(native.current){observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});arm()}
  resumeNative.current=arm
  for(const type of ['pointerdown','keydown','input','submit'])document.addEventListener(type,resume,true)
  document.addEventListener('click',click,true)
  window.addEventListener('popstate',pop);window.addEventListener('beforeunload',unload)
  return()=>{for(const type of ['pointerdown','keydown','input','submit'])document.removeEventListener(type,resume,true);active=false;observer.disconnect();watcher.current?.destroy();watcher.current=null;resumeNative.current=null;window.clearTimeout(exitTimer.current);document.removeEventListener('click',click,true);window.removeEventListener('popstate',pop);window.removeEventListener('beforeunload',unload)}
 },[request])
 const value=useMemo(()=>register,[register])
 return <Context.Provider value={value}><NavigationContext.Provider value={request}><ExitContext.Provider value={()=>{if(!busy&&!leaving.current)request(()=>setExitOpen(true))}}>{children}
  {notice && <p className="exit-notice" role="status">{notice} <button type="button" className="text-button" onClick={()=>{leaving.current=false;setNotice('');resumeNative.current?.()}}>계속 사용</button></p>}
  <FeedbackDialog open={!!leaveAction} confirmDisabled={busy} mode="confirm" title="작성 중인 내용이 있어요" description="저장하지 않은 변경사항은 사라집니다. 나가시겠어요?" cancelLabel="계속 작성" confirmLabel="나가기" onClose={()=>setLeaveAction(null)} onConfirm={()=>leaveAction?.()}/>
  <FeedbackDialog open={exitOpen} confirmDisabled={busy} mode="confirm" title="Moneysheet를 정말 나가겠습니까?" description={dirty.current.size || exitDirty.current.size ? "저장하지 않은 변경사항은 사라집니다." : ""} cancelLabel="계속 사용" confirmLabel="종료" onClose={()=>setExitOpen(false)} onConfirm={async()=>{
   if(current.current.busy || leaving.current)return
   if(beforeExit && !await beforeExit())throw new Error('Google 가입을 취소하지 못했어요. 다시 시도해 주세요.')
   if(leaving.current)return
   leaving.current=true
   watcher.current?.destroy();watcher.current=null
   setExitOpen(false)
   const closeWindow=()=>{try{window.close()}catch{setNotice('앱을 닫지 못했어요. 브라우저의 탭 닫기 또는 뒤로가기로 나갈 수 있어요.')}}
   if(native.current || installed() || /Android/i.test(navigator.userAgent)){
    closeWindow()
    // If Chromium refuses script-close, stop intercepting Back instead of looping.
    exitTimer.current=window.setTimeout(()=>{
     if(!window.closed)setNotice('앱이 닫히지 않았다면 뒤로가기를 한 번 더 눌러 주세요.')
    },500)
   }else if(hadPrevious.current)window.history.go(-2)
   else {
    closeWindow()
    exitTimer.current=window.setTimeout(()=>{if(!window.closed)setNotice('브라우저의 탭 닫기 또는 뒤로가기로 나갈 수 있어요.')},500)
   }
  }}/>
 </ExitContext.Provider></NavigationContext.Provider></Context.Provider>
}
