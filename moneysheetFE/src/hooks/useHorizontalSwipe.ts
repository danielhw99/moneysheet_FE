import { useEffect, useRef, type TouchEvent, type MouseEvent } from 'react'

type Gesture = { id: number; x: number; y: number }
export function useHorizontalSwipe({disabled=false,onSwipe}:{disabled?:boolean;onSwipe:(offset:-1|1,element:HTMLElement)=>void}) {
 const gesture=useRef<Gesture|null>(null),suppressClickUntil=useRef(0)
 useEffect(()=>{gesture.current=null},[disabled])
 return {
  onTouchStart(event:TouchEvent<HTMLElement>) {
   gesture.current=null
   if(disabled || event.touches.length!==1 || document.querySelector('dialog[open]'))return
   const target=event.target
   if(!(target instanceof Element) || target.closest('input, textarea, select, a, [contenteditable]:not([contenteditable="false"]), button:not(.day-cell), [role="button"], [data-no-swipe]'))return
   const touch=event.touches[0]
   // Leave the device's edge Back gestures to the operating system.
   if(touch.clientX<24 || touch.clientX>window.innerWidth-24)return
   gesture.current={id:touch.identifier,x:touch.clientX,y:touch.clientY}
  },
  onTouchMove(event:TouchEvent<HTMLElement>) {
   const start=gesture.current
   if(!start)return
   if(disabled || event.touches.length!==1){gesture.current=null;return}
   const touch=event.touches[0],dx=Math.abs(touch.clientX-start.x),dy=Math.abs(touch.clientY-start.y)
   if(dy>=12 && dy>=dx)gesture.current=null
  },
  onTouchEnd(event:TouchEvent<HTMLElement>) {
   const start=gesture.current;gesture.current=null
   if(!start || disabled || event.touches.length || document.querySelector('dialog[open]'))return
   const touch=Array.from(event.changedTouches).find(value=>value.identifier===start.id)
   if(!touch)return
   const dx=touch.clientX-start.x,dy=touch.clientY-start.y
   if(Math.abs(dx)<56 || Math.abs(dx)<Math.abs(dy)*1.5)return
   event.preventDefault() // A swipe must not also activate a calendar date or list item.
   suppressClickUntil.current=Date.now()+450
   onSwipe(dx<0?1:-1,event.currentTarget)
  },
  onTouchCancel(){gesture.current=null},
  onClickCapture(event:MouseEvent<HTMLElement>) {
   if(event.detail>0 && Date.now()<suppressClickUntil.current){event.preventDefault();event.stopPropagation()}
  },
 }
}

// Use the same buttons as taps/keyboard navigation, including disabled and dirty-form checks.
export function activateSwipeArrow(offset:-1|1,element:HTMLElement) {
 element.querySelector<HTMLButtonElement>(`button[data-swipe-move="${offset}"]`)?.click()
}
