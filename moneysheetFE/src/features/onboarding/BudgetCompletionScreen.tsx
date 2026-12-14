import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CompletionOrigin } from './OnboardingProvider'
import './budget-completion.css'

export default function BudgetCompletionScreen({origin,onGuide}:{origin:CompletionOrigin|null;onGuide:()=>void}) {
 const heading=useRef<HTMLHeadingElement>(null)
 const [moving,setMoving]=useState(!!origin)
 useLayoutEffect(()=>{
  const element=heading.current
  if(!element)return
  if(!origin||!origin.width||!origin.height||!element.animate){setMoving(false);return}
  let active=true,motion:Animation|undefined
  const frame=requestAnimationFrame(()=>{
   const after=element.getBoundingClientRect()
   if(!after.width||!after.height){setMoving(false);return}
   motion=element.animate([
    {visibility:'visible',transform:`translate(${origin.left-after.left}px,${origin.top-after.top}px) scale(${origin.width/after.width},${origin.height/after.height})`},
    {visibility:'visible',transform:'translate(0,0) scale(1,1)'},
   ],{duration:1100,easing:'cubic-bezier(.4,0,.6,1)'})
   void motion.finished.then(()=>{if(active){setMoving(false)}}).catch(()=>{})
  })
  return()=>{active=false;cancelAnimationFrame(frame);motion?.cancel()}
 },[origin])
 useEffect(() => {
  if (moving) return
  const frame = requestAnimationFrame(() => heading.current?.focus({preventScroll:true}))
  return () => cancelAnimationFrame(frame)
 }, [moving])
 return <section className="budget-completion-screen" aria-label="월 예산 준비 완료" data-moving={moving}>
  <h1 id="guide-title" ref={heading} tabIndex={-1}>완료</h1>
  <div className="budget-completion-message"><span className="budget-completion-emoji" aria-hidden="true">🌱</span><p>모든 준비를 마쳤습니다.</p><p>사용 가이드를 확인해주세요.</p></div>
  <button type="button" className="primary-button" disabled={moving} onClick={onGuide}>사용 가이드 보기</button>
 </section>
}
