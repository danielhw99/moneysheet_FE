import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import FeedbackDialog from '../components/FeedbackDialog'
import Toast from '../components/Toast'
import { EXIT_CONFIRMATION_MS, isConfirmedExit } from './doubleBackExit'

type Register = (key: symbol, dirty: boolean) => () => void
const Context = createContext<Register | null>(null)
const NavigationContext = createContext<((action: () => void) => void) | null>(null)
const navigateImmediately = (action: () => void) => action()
export function useConfirmNavigation() { return useContext(NavigationContext) ?? navigateImmediately }
const ExitContext = createContext<(() => void) | null>(null)
export function useRequestExit() { return useContext(ExitContext) ?? (() => {}) }
const MARK = 'moneysheetBackGuard'
type NativeCloseWatcher = EventTarget & {destroy:()=>void}
type CloseSupport = {CloseWatcher?:new()=>NativeCloseWatcher}
const installed = () => window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: fullscreen)').matches

export function useUnsavedChanges(dirty: boolean) {
 const register = useContext(Context), key = useRef(Symbol())
 useLayoutEffect(() => register?.(key.current, dirty), [register, dirty])
}

export function BackNavigation({children,busy,beforeExit}:{children:ReactNode;root:boolean;busy:boolean;onHome:()=>void;beforeExit?:()=>Promise<boolean>}) {
 const dirty = useRef(new Set<symbol>())
 const replay = useRef(false), leaving = useRef(false), active = useRef(false)
 const current = useRef({busy,beforeExit})
 useLayoutEffect(() => { current.current = {busy,beforeExit} }, [busy,beforeExit])
 const [leaveAction,setLeaveAction] = useState<(() => void) | null>(null)
 const [notice,setNotice] = useState('')
 const firstBack = useRef<number | null>(null)
 const noticeTimer = useRef<number | undefined>(undefined)
 const watcher = useRef<NativeCloseWatcher | null>(null)
 const close = useCallback(async () => {
  if (leaving.current || current.current.busy) return
  leaving.current = true
  firstBack.current = null
  window.clearTimeout(noticeTimer.current)
  setNotice('')
  // Pending signup cleanup is best effort. Its failure must not reopen auth screens.
  let cleanupTimer: number | undefined
  try {
   const cleanup = current.current.beforeExit
   if (cleanup) await Promise.race([
    Promise.resolve().then(cleanup).catch(() => false),
    new Promise(resolve => { cleanupTimer = window.setTimeout(resolve,1500) }),
   ])
  } finally { window.clearTimeout(cleanupTimer) }
  if (!active.current) return
  watcher.current?.destroy(); watcher.current = null
  try { window.close() } catch { /* Some browsers refuse script-initiated close. */ }
  if (!window.closed) setNotice('브라우저에서 종료를 허용하지 않아요. 탭을 닫아 주세요.')
 }, [])
 const requestExit = useCallback(() => {
  if (leaving.current) return
  if (current.current.busy) {
   firstBack.current = null
   window.clearTimeout(noticeTimer.current)
   setNotice('처리 중이에요. 잠시 후 다시 눌러 주세요.')
   noticeTimer.current = window.setTimeout(() => setNotice(''),EXIT_CONFIRMATION_MS)
   return
  }
  const now = performance.now()
  if (isConfirmedExit(firstBack.current,now)) { void close(); return }
  firstBack.current = now
  setNotice('한 번 더 누르면 종료됩니다')
  window.clearTimeout(noticeTimer.current)
  noticeTimer.current = window.setTimeout(() => { firstBack.current = null; setNotice('') },EXIT_CONFIRMATION_MS)
 }, [close])
 const register = useCallback<Register>((key,changed) => {
  if (changed) dirty.current.add(key); else dirty.current.delete(key)
  return () => { dirty.current.delete(key) }
 }, [])
 const request = useCallback((action: () => void) => {
  firstBack.current = null
  window.clearTimeout(noticeTimer.current)
  setNotice('')
  if (dirty.current.size) setLeaveAction(() => action)
  else action()
 }, [])
 useEffect(() => {
  active.current = true
  const Watcher = (window as Window & CloseSupport).CloseWatcher
  const native = !!Watcher && !!installed()
  const ensureGuard = () => {
   if (window.history.state?.[MARK] !== true)
    window.history.pushState({...window.history.state,[MARK]:true},'')
  }
  if (!native) ensureGuard()
  const click = (event: MouseEvent) => {
   if (replay.current || !(event.target instanceof Element)) return
   const button = event.target.closest<HTMLButtonElement>('button')
   if (!button || button.disabled) return
   const back = button.getAttribute('aria-label') === '뒤로가기' || button.hasAttribute('data-back-navigation')
   if (back) { event.preventDefault(); event.stopImmediatePropagation(); requestExit(); return }
   if (button.closest('dialog')) return
   const navigation = button.hasAttribute('data-discard-input') || button.closest('.bottom-nav, .date-strip, .category-direction-tabs') || (button.closest('form') && button.textContent?.trim() === '취소')
   if (!navigation || !dirty.current.size) return
   event.preventDefault(); event.stopImmediatePropagation()
   request(() => { if (!button.isConnected) return; replay.current = true; try { button.click() } finally { replay.current = false } })
  }
  const pop = () => { if (!native) ensureGuard(); if (!leaving.current) requestExit() }
  const cancel = (event: Event) => {
   if (!(event.target instanceof HTMLDialogElement) || leaving.current) return
   event.preventDefault(); event.stopImmediatePropagation(); requestExit()
  }
  const unload = (event: BeforeUnloadEvent) => {
   if (dirty.current.size && !leaving.current) { event.preventDefault(); event.returnValue = '' }
  }
  // A native dialog owns Back while open. Its cancel event uses the same policy.
  const arm = () => {
   if (!active.current || !native || !Watcher) return
   if (leaving.current || document.querySelector('dialog[open]')) { watcher.current?.destroy(); watcher.current = null; return }
   if (watcher.current) return
   const next = new Watcher(); watcher.current = next
   next.addEventListener('close',() => { watcher.current = null; if (!leaving.current) { requestExit(); queueMicrotask(arm) } },{once:true})
  }
  const observer = new MutationObserver(arm)
  if (native) { observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']}); arm() }
  document.addEventListener('click',click,true)
  document.addEventListener('cancel',cancel,true)
  window.addEventListener('popstate',pop)
  window.addEventListener('beforeunload',unload)
  return () => {
   active.current = false
   observer.disconnect(); watcher.current?.destroy(); watcher.current = null
   window.clearTimeout(noticeTimer.current)
   document.removeEventListener('click',click,true); document.removeEventListener('cancel',cancel,true)
   window.removeEventListener('popstate',pop); window.removeEventListener('beforeunload',unload)
  }
 }, [request,requestExit])
 return <Context.Provider value={register}><NavigationContext.Provider value={request}><ExitContext.Provider value={requestExit}>
  {children}
  <Toast message={notice}>{leaving.current && <button type="button" className="text-button" onClick={() => { leaving.current = false; firstBack.current = null; setNotice('') }}>계속 사용</button>}</Toast>
  <FeedbackDialog open={!!leaveAction} confirmDisabled={busy} mode="confirm" title="작성 중인 내용이 있어요" description="저장하지 않은 변경사항은 사라집니다. 나가시겠어요?" cancelLabel="계속 작성" confirmLabel="나가기" onClose={() => setLeaveAction(null)} onConfirm={() => { const action = leaveAction; setLeaveAction(null); action?.() }}/>
 </ExitContext.Provider></NavigationContext.Provider></Context.Provider>
}
