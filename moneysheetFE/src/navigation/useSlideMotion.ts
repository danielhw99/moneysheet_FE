import {useLayoutEffect,useRef} from 'react'
import type {SlideDirection} from './screenTransition'

// Animate the current DOM only; route state, input refs and the sibling bottom menu stay intact.
export function useSlideMotion<T extends HTMLElement>(key:string,direction:(previous:string)=>SlideDirection,firstChild=false){
 const ref=useRef<T>(null),previous=useRef(key)
 useLayoutEffect(()=>{
  const from=previous.current;previous.current=key
  if(from===key)return
  const move=direction(from)
  const host=ref.current,target=firstChild?host?.firstElementChild:host
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)')
  if(move==='none'||!(target instanceof HTMLElement)||!target.animate||preference?.matches)return
  target.getAnimations?.().filter(animation=>animation.id==='moneysheet-screen-slide').forEach(animation=>animation.cancel())
  host?.setAttribute('data-screen-motion',move)
  target.setAttribute('data-slide-direction',move)
  const animation=target.animate([{transform:`translateX(${move==='forward'?'-':''}100%)`},{transform:'translateX(0)'}],{duration:280,easing:'cubic-bezier(.22,.61,.36,1)'})
  animation.id='moneysheet-screen-slide'
  const clear=()=>{host?.removeAttribute('data-screen-motion');target.removeAttribute('data-slide-direction')}
  void animation.finished.then(clear,()=>{})
  const reduce=()=>{if(preference?.matches){animation.cancel();clear()}}
  preference?.addEventListener?.('change',reduce)
  return()=>{preference?.removeEventListener?.('change',reduce);animation.cancel();clear()}
 },[key])
 return ref
}
