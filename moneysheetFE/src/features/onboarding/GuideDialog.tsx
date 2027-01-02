import BudgetCompletionScreen from './BudgetCompletionScreen'
import { useEffect, useRef, useState } from 'react'
import { useOnboarding } from './OnboardingProvider'
import { guidePagesFor } from './tutorialPages'
import type { LivingBudgetPaymentMode } from '../../data/models'
import GuideManualContent from './GuideManualContent'
import FeedbackDialog from '../../components/FeedbackDialog'
import GuideManual from './GuideManual'
import QueryStatus from '../../components/QueryStatus'
import { useDesktopLayout } from '../../hooks/useDesktopLayout'
export default function GuideDialog({onFinish,paymentMode,paymentLoading=false,paymentError='',onPaymentRetry}:{onFinish?:()=>void;paymentMode?:LivingBudgetPaymentMode;paymentLoading?:boolean;paymentError?:string;onPaymentRetry?:()=>void}) {
 const desktop=useDesktopLayout()
 const tutorialPages=paymentError ? [] : guidePagesFor(paymentMode)
 const guide=useOnboarding(),dialog=useRef<HTMLDialogElement>(null)
 const [index,setIndex]=useState(0),body=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null)
 const manualBack=useRef<(() => boolean) | null>(null)
 const manual=!!guide?.manualOpen
 const notice=guide?.stage==='overview' && !manual
 const open=!!guide?.guideOpen && !notice
 useEffect(()=>{
  const element=dialog.current
  if(!open||!element)return
  const frame=element.closest('.phone-frame')
  const position=()=>{
   const viewport=window.visualViewport,rect=frame?.getBoundingClientRect()
   const viewportLeft=viewport?.offsetLeft??0,viewportTop=viewport?.offsetTop??0
   const frameVisible=!!rect&&rect.width>0&&rect.height>0
   const bounds={left:Math.max(viewportLeft,frameVisible?rect.left:viewportLeft),top:Math.max(viewportTop,frameVisible?rect.top:viewportTop),right:Math.min(viewportLeft+(viewport?.width??window.innerWidth),frameVisible?rect.right:Infinity),bottom:Math.min(viewportTop+(viewport?.height??window.innerHeight),frameVisible?rect.bottom:Infinity)}
   const availableWidth=Math.max(1,bounds.right-bounds.left),availableHeight=Math.max(1,bounds.bottom-bounds.top)
   const width=availableWidth,height=availableHeight
   const left=bounds.left+(availableWidth-width)/2,top=bounds.top+(availableHeight-height)/2
   Object.assign(element.style,{position:'fixed',inset:'auto',left:`${left}px`,top:`${top}px`,width:`${width}px`,height:`${height}px`,maxWidth:`${width}px`,maxHeight:`${height}px`,margin:'0',border:'0',borderRadius:'0',boxShadow:'none'})
  }
  setIndex(0);position();element.showModal()
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(position)
  if(frame)observer?.observe(frame)
  window.addEventListener('resize',position);window.addEventListener('scroll',position,true)
  window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position)
  return()=>{observer?.disconnect();window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);window.visualViewport?.removeEventListener('resize',position);window.visualViewport?.removeEventListener('scroll',position);if(element.open)element.close()}
 },[open])
 useEffect(()=>{if(open){if(body.current)body.current.scrollTop=0;heading.current?.focus({preventScroll:true})}},[index,open,guide?.stage])
 if(notice && guide) return <FeedbackDialog open mode="alert" title="준비가 끝났어요" description="사용 가이드는 앱 설정에서 언제든 확인할 수 있어요." confirmLabel="시작하기" onClose={() => { guide.closeGuide(true); onFinish?.() }}>{desktop ? <p className="guide-finish-path">왼쪽 메뉴의 앱 설정 → 사용 가이드</p> : <figure className="budget-guide-location"><img src={import.meta.env.BASE_URL+'guides/usage-guide-location.png'} alt="앱 설정 메뉴에서 빨간 네모로 강조한 사용 가이드" width="480" height="682"/></figure>}</FeedbackDialog>
 if(!open||!guide)return null
 const activeIndex=Math.min(index,tutorialPages.length-1),page=tutorialPages[activeIndex],last=activeIndex===tutorialPages.length-1
 const finish=(completed:boolean)=>{guide.closeGuide(completed);if(!manual)onFinish?.()}
 return <dialog ref={dialog} className="guide-dialog tutorial-dialog" aria-labelledby="guide-title" onCancel={e=>{e.preventDefault();if(manual && manualBack.current?.())return;finish(false)}}>
  {paymentError ? <><header className="tutorial-header"><h2 id="guide-title">사용 가이드</h2></header><div className="tutorial-body"><QueryStatus loading={paymentLoading} error={paymentError} retry={() => onPaymentRetry?.()}/></div><footer className="tutorial-actions"><button className="secondary-button" onClick={()=>finish(false)}>닫기</button></footer></> : manual ? <GuideManual pages={tutorialPages} onClose={()=>finish(false)} backAction={manualBack}/> : guide.stage==='complete'?<BudgetCompletionScreen origin={guide.completionOrigin} onGuide={guide.beginTutorial}/>:<>
  <header className="tutorial-header"><span>사용 가이드</span></header>
  <div className="tutorial-body" ref={body}><div className="tutorial-page" data-finish={page.id === 'finish'}><h2 id="guide-title" ref={heading} tabIndex={-1}>{page.title}</h2><GuideManualContent page={page}/></div>
  </div>
  <footer className="tutorial-actions"><span className="tutorial-progress" aria-label="진행 상황">{activeIndex+1} / {tutorialPages.length}</span><div className="tutorial-navigation">{activeIndex>0&&<button className="secondary-button" onClick={()=>setIndex(Math.max(0,activeIndex-1))}>이전</button>}
   <button className="primary-button" disabled={paymentLoading} onClick={()=>{if(!paymentLoading){if(last)finish(true);else setIndex(activeIndex+1)}}}>{last ? '시작하기' : '다음'}</button>
  </div></footer></>}
 </dialog>
}
