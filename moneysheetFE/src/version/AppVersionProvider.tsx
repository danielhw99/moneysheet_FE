import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useConfirmNavigation } from '../navigation/BackNavigation'
import { compareVersions, currentVersion, loadLatestVersion } from './version'

type Lookup = {status:'loading'|'ready'|'error'; latest:string|null}
type State = Lookup & {updateAvailable:boolean; dismissed:boolean; retry:()=>void; dismiss:()=>void; reload:()=>void}
const Context=createContext<State|null>(null)
const reloadPage=()=>window.location.reload()
export function AppVersionProvider({children,load=loadLatestVersion,reload=reloadPage}:{children:ReactNode;load?:(signal:AbortSignal)=>Promise<string>;reload?:()=>void}) {
 const [result,setResult]=useState<Lookup>({status:'loading',latest:null})
 const [attempt,setAttempt]=useState(0),[dismissedVersion,setDismissedVersion]=useState<string|null>(null)
 useEffect(()=>{
  const controller=new AbortController()
  let active=true
  setResult({status:'loading',latest:null})
  const timeout=window.setTimeout(()=>{
   if(!active)return
   active=false;controller.abort();setResult({status:'error',latest:null})
  },8000)
  Promise.resolve().then(()=>load(controller.signal)).then(latest=>{
   // Validate even injected loaders; never let malformed metadata break rendering.
   compareVersions(latest,currentVersion)
   if(active)setResult({status:'ready',latest})
  }).catch(()=>{if(active)setResult({status:'error',latest:null})}).finally(()=>window.clearTimeout(timeout))
  return()=>{active=false;controller.abort();window.clearTimeout(timeout)}
 },[attempt,load])
 const retry=useCallback(()=>setAttempt(value=>value+1),[])
 const dismiss=useCallback(()=>setDismissedVersion(result.latest),[result.latest])
 const value=useMemo(()=>({...result,updateAvailable:result.status==='ready' && !!result.latest && compareVersions(result.latest,currentVersion)>0,
  dismissed:!!result.latest && dismissedVersion===result.latest,retry,dismiss,reload}),[result,dismissedVersion,retry,dismiss,reload])
 return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useAppVersion(){
 const value=useContext(Context)
 if(!value)throw new Error('AppVersionProvider가 필요합니다.')
 return value
}
export function useReloadApp(busy:boolean){
 const state=useAppVersion(),confirm=useConfirmNavigation()
 const current=useRef({busy,state})
 useLayoutEffect(()=>{current.current={busy,state}},[busy,state])
 return useCallback(()=>{
  if(current.current.busy || !current.current.state.updateAvailable)return
  confirm(()=>{if(!current.current.busy && current.current.state.updateAvailable)current.current.state.reload()})
 },[confirm])
}
