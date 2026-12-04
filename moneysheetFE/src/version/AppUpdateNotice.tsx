import { useEffect, useState } from 'react'
import FeedbackDialog from '../components/FeedbackDialog'
import { useAppVersion, useReloadApp } from './AppVersionProvider'
import { currentVersion } from './version'

export default function AppUpdateNotice({busy=false,allowed=true}:{busy?:boolean;allowed?:boolean}){
 const state=useAppVersion(),reload=useReloadApp(busy)
 const [visible,setVisible]=useState(false)
 const eligible=state.phase==='idle' && allowed && !busy && state.updateAvailable && !state.dismissed
 useEffect(()=>{
  if(!eligible){setVisible(false);return}
  if(visible)return
  let timer:number|undefined
  const schedule=()=>{
   if(timer!==undefined)return
   timer=window.setTimeout(()=>{
    timer=undefined
    if(!document.querySelector('dialog[open]'))setVisible(true)
   },500)
  }
  const observer=new MutationObserver(schedule)
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
  schedule()
  return()=>{observer.disconnect();window.clearTimeout(timer)}
 },[eligible,visible])
 return <FeedbackDialog open={visible && eligible} mode="confirm" title="새 버전이 있어요"
  description={`현재 버전 ${currentVersion} → 최신 버전 ${state.latest}\n새로고침하여 업데이트해 주세요. 작성 중인 내용은 먼저 저장해 주세요.`}
  confirmLabel="새로고침" cancelLabel="나중에" confirmDisabled={busy}
  onConfirm={reload} onClose={()=>{setVisible(false);state.dismiss()}}/>
}
