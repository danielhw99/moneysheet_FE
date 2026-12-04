import { useEffect, useRef } from 'react'
import FeedbackDialog from '../components/FeedbackDialog'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAppVersion } from './AppVersionProvider'
import { currentVersion } from './version'
import './version.css'

export default function AppUpdateStatus(){
 const state=useAppVersion(),dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  if(state.phase!=='updating' || !dialog.current)return
  const element=dialog.current
  element.showModal();element.focus()
  return()=>{if(element.open)element.close()}
 },[state.phase])
 if(state.phase==='updating')return <dialog ref={dialog} tabIndex={-1} className="app-update-screen" aria-labelledby="app-update-title" aria-busy="true" onCancel={event=>event.preventDefault()}>
  <section className="app-update-content">
   <LoadingSpinner/><h1 id="app-update-title">업데이트 중입니다</h1>
   <p>최신 화면을 불러오고 있어요. 잠시 기다려 주세요.</p>
   <dl><div><dt>현재 버전</dt><dd>{currentVersion}</dd></div><div><dt>업데이트 버전</dt><dd>{state.latest ?? currentVersion}</dd></div></dl>
   {state.latestBuildId && <p>배포 {state.latestBuildId.slice(0,8)}</p>}
  </section>
 </dialog>
 return <FeedbackDialog open={state.phase==='updated'||state.phase==='failed'} mode="alert"
  title={state.phase==='updated'?'업데이트 완료':'업데이트를 완료하지 못했어요'}
  description={state.phase==='updated'?`현재 버전 ${currentVersion}이 적용됐어요.`:'최신 화면이 적용되지 않았어요. 네트워크를 확인한 뒤 버전 정보에서 다시 시도해 주세요.'}
  confirmLabel="확인" onClose={state.closeUpdate}/>
}
