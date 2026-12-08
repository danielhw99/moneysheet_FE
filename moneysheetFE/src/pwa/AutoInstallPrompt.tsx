import { createContext, useCallback, useMemo, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export const INSTALL_LABEL='Moneysheet 다운로드 (설치)'
export const MANUAL_INSTALL_MESSAGE='Android Chrome: 주소창 오른쪽 ⋮ → 앱 설치 또는 홈 화면에 추가\nSafari: 공유 → 홈 화면에 추가'
type InstallEvent = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
type InstallState = { event: InstallEvent | null; installed: boolean; installing: boolean; install: () => Promise<boolean> }
const Context=createContext<InstallState | null>(null)
export function useInstallPrompt() { return useContext(Context) }
async function manualInstall(){window.alert(MANUAL_INSTALL_MESSAGE);return false}
export function useInstallAction(){return useContext(Context)??{event:null,installed:false,installing:false,install:manualInstall}}
function standalone(){return !!window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone===true}

// Capture the browser event early; consume it synchronously only on a user action.
export function InstallPromptProvider({children}:{children:ReactNode}) {
 const [event,setEvent]=useState<InstallEvent|null>(null),[installed,setInstalled]=useState(false),[installing,setInstalling]=useState(false)
 const available=useRef<InstallEvent|null>(null),working=useRef(false),completed=useRef(false)
 useEffect(()=>{
  const media=window.matchMedia?.('(display-mode: standalone)')
  const sync=()=>{const value=standalone();completed.current=value;setInstalled(value);if(value){available.current=null;setEvent(null)}}
  const receive=(value:Event)=>{
   if(typeof (value as InstallEvent).prompt!=='function'||completed.current)return
   value.preventDefault();available.current=value as InstallEvent;setEvent(value as InstallEvent)
  }
  const installedElsewhere=()=>{completed.current=true;available.current=null;setEvent(null);setInstalled(true)}
  sync();media?.addEventListener('change',sync)
  window.addEventListener('beforeinstallprompt',receive);window.addEventListener('appinstalled',installedElsewhere)
  return ()=>{media?.removeEventListener('change',sync);window.removeEventListener('beforeinstallprompt',receive);window.removeEventListener('appinstalled',installedElsewhere)}
 },[])
 const install=useCallback(async()=>{
  if(working.current||completed.current)return false
  const pending=available.current
  if(!pending)return manualInstall()
  working.current=true;setInstalling(true);available.current=null;setEvent(null)
  try {await pending.prompt();return true}
  catch {window.alert('설치창을 열 수 없습니다. 다시 시도해 주세요.');return false}
  finally {working.current=false;setInstalling(false)}
 },[])
 const value=useMemo(()=>({event,installed,installing,install}),[event,installed,installing,install])
 return <Context.Provider value={value}>{children}</Context.Provider>
}
