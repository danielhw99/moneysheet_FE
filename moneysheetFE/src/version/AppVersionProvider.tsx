import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useConfirmNavigation } from '../navigation/BackNavigation'
import { compareVersions, currentBuildId, currentVersion, loadLatestRelease, normalizeRelease, type Release } from './version'
import AppUpdateStatus from './AppUpdateStatus'

type Lookup = {status:'loading'|'ready'|'error'; latest:string|null; latestBuildId:string|null}
export type UpdatePhase = 'idle'|'updating'|'updated'|'failed'
type State = Lookup & {updateAvailable:boolean; dismissed:boolean; phase:UpdatePhase; retry:()=>void; dismiss:()=>void; reload:()=>void; closeUpdate:()=>void}
const Context=createContext<State|null>(null)
const reloadPage=()=>window.location.reload()
const pendingKey='moneysheet.pendingUpdate'
function restoredPhase():UpdatePhase {
 try {
  const saved=sessionStorage.getItem(pendingKey)
  if(!saved)return 'idle'
  sessionStorage.removeItem(pendingKey)
  const target=JSON.parse(saved)
  if(typeof target.startedAt!=='number' || Date.now()-target.startedAt>600000 || target.startedAt>Date.now())return 'idle'
  return target.version===currentVersion && (!target.buildId || target.buildId===currentBuildId) ? 'updated' : 'failed'
 }catch{return 'idle'}
}
export function AppVersionProvider({children,load=loadLatestRelease,reload=reloadPage}:{children:ReactNode;load?:(signal:AbortSignal)=>Promise<string|Release>;reload?:()=>void}) {
 const [result,setResult]=useState<Lookup>({status:'loading',latest:null,latestBuildId:null})
 const [attempt,setAttempt]=useState(0),[dismissedVersion,setDismissedVersion]=useState<string|null>(null)
 const [phase,setPhase]=useState<UpdatePhase>('idle')
 const restored=useRef(false),lastCheck=useRef(0),updating=useRef(false)
 useEffect(()=>{if(!restored.current){restored.current=true;setPhase(restoredPhase())}},[])
 useEffect(()=>{
  const controller=new AbortController()
  let active=true
  lastCheck.current=Date.now()
  setResult({status:'loading',latest:null,latestBuildId:null})
  const timeout=window.setTimeout(()=>{
   if(!active)return
   active=false;controller.abort();setResult({status:'error',latest:null,latestBuildId:null})
  },8000)
  Promise.resolve().then(()=>load(controller.signal)).then(value=>{
   const latest=normalizeRelease(value)
   if(active)setResult({status:'ready',latest:latest.version,latestBuildId:latest.buildId})
  }).catch(()=>{if(active)setResult({status:'error',latest:null,latestBuildId:null})}).finally(()=>window.clearTimeout(timeout))
  return()=>{active=false;controller.abort();window.clearTimeout(timeout)}
 },[attempt,load])
 const retry=useCallback(()=>setAttempt(value=>value+1),[])
 useEffect(()=>{
  const resume=()=>{
   if(document.visibilityState==='hidden' || updating.current || Date.now()-lastCheck.current<30000)return
   lastCheck.current=Date.now();retry()
  }
  window.addEventListener('focus',resume);document.addEventListener('visibilitychange',resume)
  return()=>{window.removeEventListener('focus',resume);document.removeEventListener('visibilitychange',resume)}
 },[retry])
 const releaseKey=result.latest+':'+result.latestBuildId
 const dismiss=useCallback(()=>setDismissedVersion(releaseKey),[releaseKey])
 const updateAvailable=result.status==='ready' && !!result.latest && (compareVersions(result.latest,currentVersion)>0 ||
  (result.latest===currentVersion && !!result.latestBuildId && result.latestBuildId!==currentBuildId))
 const beginUpdate=useCallback(()=>{
  if(updating.current || !updateAvailable)return
  updating.current=true
  try{sessionStorage.setItem(pendingKey,JSON.stringify({version:result.latest,buildId:result.latestBuildId,startedAt:Date.now()}))}catch{/* Reload still works; no completion claim without a stored target. */}
  setPhase('updating')
 },[updateAvailable,result.latest,result.latestBuildId])
 useEffect(()=>{
  if(phase!=='updating')return
  const timer=window.setTimeout(()=>{
   try{reload()}catch{updating.current=false;setPhase('failed');try{sessionStorage.removeItem(pendingKey)}catch{/* Storage may be blocked. */}}
  },250)
  const timeout=window.setTimeout(()=>{updating.current=false;setPhase('failed');try{sessionStorage.removeItem(pendingKey)}catch{/* Storage may be blocked. */}},15000)
  return()=>{window.clearTimeout(timer);window.clearTimeout(timeout)}
 },[phase,reload])
 const closeUpdate=useCallback(()=>{updating.current=false;setPhase('idle')},[])
 const value=useMemo(()=>({...result,updateAvailable,phase,
  dismissed:!!result.latest && dismissedVersion===releaseKey,retry,dismiss,reload:beginUpdate,closeUpdate}),
 [result,updateAvailable,phase,dismissedVersion,releaseKey,retry,dismiss,beginUpdate,closeUpdate])
 return <Context.Provider value={value}>{children}<AppUpdateStatus/></Context.Provider>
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
