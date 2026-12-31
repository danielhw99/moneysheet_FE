import { createContext, useCallback, useMemo, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import FeedbackDialog from '../components/FeedbackDialog'

export const INSTALL_LABEL='Moneysheet 다운로드 (설치)'
export const INSTALL_WAITING_LABEL='Moneysheet 다운로드 (설치 준비 중)'

export function mobileInstallPlatform(): 'ios'|'android'|null {
 const ua=navigator.userAgent
 if(/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1))return 'ios'
 return /Android/i.test(ua)?'android':null
}
export function manualInstallMessage(platform:'ios'|'android') {
 return platform==='ios'?'Safari에서 공유 버튼을 누른 뒤 ‘홈 화면에 추가’를 선택해 주세요.':'브라우저 메뉴(⋮)에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택해 주세요.'
}
type InstallEvent = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
declare global { interface Window { __moneysheetInstall?: { event: InstallEvent | null } } }

type InstallState = { eligible: boolean; event: InstallEvent | null; supported: boolean; manualRequired: boolean; installed: boolean; installing: boolean; install: () => Promise<boolean> }
const Context=createContext<InstallState | null>(null)
export function useInstallPrompt() { return useContext(Context) }
export function useInstallAction(){return useContext(Context)??{eligible:mobileInstallPlatform()!==null,event:null,supported:false,manualRequired:false,installed:standalone(),installing:false,install:async()=>false}}
function standalone(){return !!window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone===true}

// Capture the browser event early; consume it synchronously only on a user action.
export function InstallPromptProvider({children}:{children:ReactNode}) {
 const [platform]=useState(mobileInstallPlatform),[manualOpen,setManualOpen]=useState(false)
 const eligible=platform!==null
 const [event,setEvent]=useState<InstallEvent|null>(null),[installed,setInstalled]=useState(false),[installing,setInstalling]=useState(false)
 const [supported,setSupported]=useState(()=> 'BeforeInstallPromptEvent' in window || 'onbeforeinstallprompt' in window)
 const [manualRequired,setManualRequired]=useState(false)
 const available=useRef<InstallEvent|null>(null),working=useRef(false),completed=useRef(false)
 useEffect(()=>{
  const media=window.matchMedia?.('(display-mode: standalone)')
  const sync=()=>{const value=standalone();completed.current=value;setInstalled(value);if(value){setManualOpen(false);available.current=null;setEvent(null);if(window.__moneysheetInstall)window.__moneysheetInstall.event=null}}
  const receive=(value:Event)=>{
   if(typeof (value as InstallEvent).prompt!=='function'||completed.current)return
   if(!eligible){value.preventDefault();if(window.__moneysheetInstall)window.__moneysheetInstall.event=null;return}
   value.preventDefault();available.current=value as InstallEvent;setEvent(value as InstallEvent);setSupported(true);setManualRequired(false)
  }
  const installedElsewhere=()=>{completed.current=true;available.current=null;setEvent(null);setInstalled(true);setManualOpen(false);if(window.__moneysheetInstall)window.__moneysheetInstall.event=null}
  sync();media?.addEventListener('change',sync)
  window.addEventListener('beforeinstallprompt',receive);window.addEventListener('appinstalled',installedElsewhere)
  const captured=window.__moneysheetInstall?.event
  if(captured)receive(captured)
  return ()=>{media?.removeEventListener('change',sync);window.removeEventListener('beforeinstallprompt',receive);window.removeEventListener('appinstalled',installedElsewhere)}
 },[eligible])
 const install=useCallback(async()=>{
  if(!eligible||working.current||completed.current)return false
  const pending=available.current
  if(!pending){if(!supported||manualRequired)setManualOpen(true);return false}
  working.current=true;setInstalling(true);setManualRequired(false);available.current=null;setEvent(null)
  if(window.__moneysheetInstall?.event===pending)window.__moneysheetInstall.event=null
  try {await pending.prompt();return true}
  catch {if(!completed.current){setManualRequired(true);setManualOpen(true)}return false}
  finally {working.current=false;setInstalling(false)}
 },[eligible,supported,manualRequired])
 const value=useMemo(()=>({eligible,event,supported,manualRequired,installed,installing,install}),[eligible,event,supported,manualRequired,installed,installing,install])
 return <Context.Provider value={value}>{children}<FeedbackDialog open={eligible&&!installed&&manualOpen} mode="alert" title="머니시트를 홈 화면에 추가해 보세요" description={platform?manualInstallMessage(platform):''} confirmLabel="확인" onClose={()=>setManualOpen(false)}/></Context.Provider>
}
