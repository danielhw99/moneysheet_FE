import {useLayoutEffect,useRef} from 'react'
import type {SlideDirection} from './screenTransition'

type Frame={element:HTMLElement;height:number;scroll:{top:number;left:number}[]}
function capture(element:HTMLElement):Frame{
 return {element:element.cloneNode(true) as HTMLElement,height:element.offsetHeight,
  scroll:[element,...element.querySelectorAll<HTMLElement>('*')].map(node=>({top:node.scrollTop,left:node.scrollLeft}))}
}

// The outgoing frame is visual only. Live forms and the bottom menu stay in React's tree.
export function useSlideMotion<T extends HTMLElement>(key:string,direction:(previous:string)=>SlideDirection,firstChild=false){
 const ref=useRef<T>(null),previous=useRef(key),frame=useRef<Frame|null>(null)
 useLayoutEffect(()=>{
  const from=previous.current;previous.current=key
  if(from===key)return
  const move=direction(from)
  const host=ref.current,target=firstChild?host?.firstElementChild:host
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)')
  if(move==='none'||!(target instanceof HTMLElement)||!target.animate||preference?.matches)return
  target.getAnimations?.().filter(animation=>animation.id==='moneysheet-screen-slide').forEach(animation=>animation.cancel())
  target.parentElement?.querySelectorAll<HTMLElement>(':scope > [data-slide-snapshot]').forEach(old=>{old.getAnimations?.().forEach(animation=>animation.cancel());old.remove()})
  host?.setAttribute('data-screen-motion',move)
  target.setAttribute('data-slide-direction',move)
  const timing={duration:300,easing:'ease-in-out'}
  const incoming=target.animate([{transform:`translateX(${move==='back'?'-':''}100%)`},{transform:'translateX(0)'}],timing)
  incoming.id='moneysheet-screen-slide'
  const outgoing=frame.current?.element
  let outgoingAnimation:Animation|undefined
  if(outgoing&&target.parentElement){
   outgoing.inert=true;outgoing.setAttribute('inert','');outgoing.setAttribute('aria-hidden','true');outgoing.setAttribute('data-slide-snapshot','true')
   outgoing.removeAttribute('id')
   outgoing.querySelectorAll('[id]').forEach(element=>element.removeAttribute('id'))
   Object.assign(outgoing.style,{position:'absolute',inset:'0',width:'100%',height:`${frame.current!.height}px`,margin:'0',pointerEvents:'none',animation:'none',zIndex:'2'})
   target.parentElement.append(outgoing)
   ;[outgoing,...outgoing.querySelectorAll<HTMLElement>('*')].forEach((node,index)=>{const position=frame.current!.scroll[index];if(position){node.scrollTop=position.top;node.scrollLeft=position.left}})
   outgoing.querySelectorAll('dialog').forEach(element=>element.remove())
   outgoingAnimation=outgoing.animate([{transform:'translateX(0)'},{transform:`translateX(${move==='forward'?'-':''}100%)`}],timing)
   outgoingAnimation.id='moneysheet-screen-slide-outgoing'
  }
  const clear=()=>{outgoing?.remove();host?.removeAttribute('data-screen-motion');target.removeAttribute('data-slide-direction')}
  void incoming.finished.then(clear,()=>{})
  const reduce=()=>{if(preference?.matches){incoming.cancel();outgoingAnimation?.cancel();clear()}}
  preference?.addEventListener?.('change',reduce)
  return()=>{preference?.removeEventListener?.('change',reduce);incoming.cancel();outgoingAnimation?.cancel();clear()}
 },[key])
 useLayoutEffect(()=>{
  const host=ref.current,target=firstChild?host?.firstElementChild:host
  if(!(target instanceof HTMLElement))return
  const remember=()=>{frame.current=capture(target)}
  remember()
  // Capture input values and scroll immediately before a navigation click mutates the DOM.
  target.addEventListener('click',remember,true)
  return()=>target.removeEventListener('click',remember,true)
 })
 return ref
}
