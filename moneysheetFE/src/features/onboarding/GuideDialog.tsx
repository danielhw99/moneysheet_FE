import { visibleViewportBounds } from '../../utils/floatingPanel'
import { useEffect, useRef, useState } from 'react'
import { useOnboarding } from './OnboardingProvider'
import { tutorialPages } from './tutorialPages'
export default function GuideDialog({onFinish}:{onFinish?:()=>void}) {
 const guide=useOnboarding(),dialog=useRef<HTMLDialogElement>(null)
 const [index,setIndex]=useState(0),body=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null)
 const open=!!guide?.guideOpen
 useEffect(()=>{
  const element=dialog.current
  if(!open||!element)return
  const frame=element.closest('.phone-frame')
  const position=()=>{
   const bounds=visibleViewportBounds(frame)
   const availableWidth=Math.max(1,bounds.right-bounds.left),availableHeight=Math.max(1,bounds.bottom-bounds.top)
   const width=Math.min(420,availableWidth),height=Math.min(760,availableHeight)
   const left=bounds.left+(availableWidth-width)/2,top=bounds.top+(availableHeight-height)/2
   Object.assign(element.style,{position:'fixed',inset:'auto',left:`${left}px`,top:`${top}px`,width:`${width}px`,height:`${height}px`,maxWidth:`${width}px`,maxHeight:`${height}px`,margin:'0'})
  }
  setIndex(0);position();element.showModal()
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(position)
  if(frame)observer?.observe(frame)
  window.addEventListener('resize',position);window.addEventListener('scroll',position,true)
  window.visualViewport?.addEventListener('resize',position);window.visualViewport?.addEventListener('scroll',position)
  return()=>{observer?.disconnect();window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);window.visualViewport?.removeEventListener('resize',position);window.visualViewport?.removeEventListener('scroll',position);if(element.open)element.close()}
 },[open])
 useEffect(()=>{if(open){if(body.current)body.current.scrollTop=0;heading.current?.focus({preventScroll:true})}},[index,open])
 if(!open||!guide)return null
 const page=tutorialPages[index],last=index===tutorialPages.length-1
 const finish=(completed:boolean)=>{guide.closeGuide(completed);onFinish?.()}
 return <dialog ref={dialog} className="guide-dialog tutorial-dialog" aria-labelledby="guide-title" onCancel={e=>{e.preventDefault();finish(false)}}>
  <header className="tutorial-header"><span>사용 가이드</span>{!last&&<button className="text-button" onClick={()=>finish(false)}>건너뛰기</button>}<span className="tutorial-progress" aria-label="진행 상황">{index+1} / {tutorialPages.length}</span></header>
  <div className="tutorial-body" ref={body}><h2 id="guide-title" ref={heading} tabIndex={-1}>{page.title}</h2><p className="tutorial-lead">{page.lead}</p>
   {page.image&&<figure className="tutorial-screenshot"><img src={import.meta.env.BASE_URL+page.image.src} alt={page.image.alt} width="472" height="668"/><figcaption>{page.title} 예시</figcaption></figure>}
   {page.example&&<section className="tutorial-example" aria-label="설명용 예시"><small>예시</small><dl>{page.example.map(([label,value],exampleIndex)=><div key={exampleIndex}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>}
   {page.paragraphs.map((text,paragraphIndex)=><p key={paragraphIndex}>{text}</p>)}
   {page.tip&&<aside className="tutorial-tip"><b>💡 tip</b><p>{page.tip}</p></aside>}
   {page.warning&&<aside className="tutorial-warning"><b>⚠ Warning</b><p>{page.warning}</p></aside>}
  </div>
  <footer className="tutorial-actions">{index>0&&<button className="secondary-button" onClick={()=>setIndex(n=>Math.max(0,n-1))}>이전</button>}
   <button className="primary-button" onClick={()=>last?finish(true):setIndex(n=>Math.min(tutorialPages.length-1,n+1))}>{last?'시작하기':`다음: ${tutorialPages[index+1].title}`}</button>
  </footer>
 </dialog>
}
