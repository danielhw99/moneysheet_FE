import { createContext, useCallback, useMemo, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export const INSTALL_LABEL='Moneysheet 다운로드 (설치)'
export const INSTALL_WAITING_LABEL='Moneysheet 다운로드 (설치 준비 중)'
export const MANUAL_INSTALL_MESSAGE='Android Chrome: 주소창 오른쪽 ⋮ → 앱 설치 또는 홈 화면에 추가\nSafari: 공유 → 홈 화면에 추가'
type InstallEvent = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
declare global { interface Window { __moneysheetInstall?: { event: InstallEvent | null } } }

type InstallState = { event: InstallEvent | null; supported: boolean; manualRequired: boolean; installed: boolean; installing: boolean; install: () => Promise<boolean> }
const Context=createContext<InstallState | null>(null)
export function useInstallPrompt() { return useContext(Context) }
async function manualInstall(){window.alert(MANUAL_INSTALL_MESSAGE);return false}
export function useInstallAction(){return useContext(Context)??{event:null,supported:false,manualRequired:false,installed:false,installing:false,install:manualInstall}}
function standalone(){return !!window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone===true}

// Capture the browser event early; consume it synchronously only on a user action.
export function InstallPromptProvider({children}:{children:ReactNode}) {
 const [event,setEvent]=useState<InstallEvent|null>(null),[installed,setInstalled]=useState(false),[installing,setInstalling]=useState(false)
 const [supported,setSupported]=useState(()=> 'BeforeInstallPromptEvent' in window || 'onbeforeinstallprompt' in window)
 const [manualRequired,setManualRequired]=useState(false)
 const available=useRef<InstallEvent|null>(null),working=useRef(false),completed=useRef(false)
 useEffect(()=>{
  const media=window.matchMedia?.('(display-mode: standalone)')
  const sync=()=>{const value=standalone();completed.current=value;setInstalled(value);if(value){available.current=null;setEvent(null);if(window.__moneysheetInstall)window.__moneysheetInstall.event=null}}
  const receive=(value:Event)=>{
   if(typeof (value as InstallEvent).prompt!=='function'||completed.current)return
   value.preventDefault();available.current=value as InstallEvent;setEvent(value as InstallEvent);setSupported(true);setManualRequired(false)
  }
  const installedElsewhere=()=>{completed.current=true;available.current=null;setEvent(null);setInstalled(true);if(window.__moneysheetInstall)window.__moneysheetInstall.event=null}
  sync();media?.addEventListener('change',sync)
  window.addEventListener('beforeinstallprompt',receive);window.addEventListener('appinstalled',installedElsewhere)
  const captured=window.__moneysheetInstall?.event
  if(captured)receive(captured)
  return ()=>{media?.removeEventListener('change',sync);window.removeEventListener('beforeinstallprompt',receive);window.removeEventListener('appinstalled',installedElsewhere)}
 },[])
 const install=useCallback(async()=>{
  if(working.current||completed.current)return false
  const pending=available.current
  if(!pending)return supported&&!manualRequired?false:manualInstall()
  working.current=true;setInstalling(true);setManualRequired(false);available.current=null;setEvent(null)
  if(window.__moneysheetInstall?.event===pending)window.__moneysheetInstall.event=null
  try {await pending.prompt();return true}
  catch {setManualRequired(true);return manualInstall()}
  finally {working.current=false;setInstalling(false)}
 },[supported,manualRequired])
 const value=useMemo(()=>({event,supported,manualRequired,installed,installing,install}),[event,supported,manualRequired,installed,installing,install])
 return <Context.Provider value={value}>{children}</Context.Provider>
}
