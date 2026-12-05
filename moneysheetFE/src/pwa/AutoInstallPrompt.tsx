import { createContext, useCallback, useMemo, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import FeedbackDialog from '../components/FeedbackDialog'
import InstallAppGuide from './InstallAppGuide'

type InstallEvent = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
const KEY = 'moneysheet:install-remind-after:v1'
const WEEK = 7 * 24 * 60 * 60 * 1000
function coolingDown() {
 try { const until=Number(localStorage.getItem(KEY));return Number.isFinite(until)&&until>Date.now() }
 catch { return false }
}
function mobileBrowser() {
 return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
}
type InstallState = { event: InstallEvent | null; installed: boolean; dismissed: boolean; dismiss: () => void; install: () => Promise<boolean> }
const Context=createContext<InstallState | null>(null)
export function useInstallPrompt() { return useContext(Context) }

// Capture installability before authentication and budget queries finish.
export function InstallPromptProvider({children}:{children:ReactNode}) {
 const [event,setEvent]=useState<InstallEvent|null>(null)
 const [installed,setInstalled]=useState(false)
 const [dismissed,setDismissed]=useState(coolingDown)
 useEffect(()=>{
  const media=window.matchMedia?.('(display-mode: standalone)')
  const sync=()=>setInstalled(!!media?.matches || (navigator as Navigator & { standalone?: boolean }).standalone===true)
  const receive=(value:Event)=>{
   if(typeof (value as InstallEvent).prompt!=='function')return
   if(mobileBrowser())value.preventDefault()
   setEvent(value as InstallEvent)
  }
  const completed=()=>{setEvent(null);setInstalled(true)}
  sync();media?.addEventListener('change',sync)
  window.addEventListener('beforeinstallprompt',receive);window.addEventListener('appinstalled',completed)
  return ()=>{media?.removeEventListener('change',sync);window.removeEventListener('beforeinstallprompt',receive);window.removeEventListener('appinstalled',completed)}
 },[])
 const dismiss=useCallback(()=>{setDismissed(true);try{localStorage.setItem(KEY,String(Date.now()+WEEK))}catch{/* Keep the dismissal for this page session. */}},[])
 const install=useCallback(async()=>{
  if(!event)return false
  setEvent(null) // Each browser event can be used only once.
  try { const result=await event.prompt();if(result.outcome==='accepted')setInstalled(true);return true }
  catch { return false }
 },[event])
 const value=useMemo(()=>({event,installed,dismissed,dismiss,install}),[event,installed,dismissed,dismiss,install])
 return <Context.Provider value={value}>{children}</Context.Provider>
}

export function AutoInstallPrompt({allowed}:{allowed:boolean}) {
 const state=useContext(Context)
 const [visible,setVisible]=useState(false)
 const [guideOpen,setGuideOpen]=useState(false)
 const fallback=useRef<HTMLButtonElement>(null)
 const eligible=!!state && allowed && !state.installed && !state.dismissed && mobileBrowser()
 useEffect(()=>{
  if(!eligible){setVisible(false);return}
  const timer=window.setTimeout(()=>{
   if(!document.querySelector('dialog[open]'))setVisible(true)
  },1200)
  return ()=>window.clearTimeout(timer)
 },[eligible])
 if(!state)return null
 return <>
  <FeedbackDialog open={visible && eligible} mode="confirm" title="MoneySheet를 앱으로 사용해 보세요"
   description={'홈 화면에 추가하면 주소창 없이 MoneySheet를 열 수 있어요.\n앱 설정 → 앱 설치 안내에서도 방법을 다시 확인할 수 있어요.'}
   cancelLabel="나중에" confirmLabel={state.event?'앱 설치':'설치 방법 보기'}
   onClose={()=>{setVisible(false);state.dismiss()}}
   onConfirm={async()=>{if(!await state.install())setGuideOpen(true)}}/>
  <InstallAppGuide open={guideOpen && !state.installed} onClose={()=>setGuideOpen(false)} triggerRef={fallback}/>
 </>
}
