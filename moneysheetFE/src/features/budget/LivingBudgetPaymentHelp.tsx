import LivingBudgetPaymentInstructions from './LivingBudgetPaymentInstructions'
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { LivingBudgetPaymentMode } from '../../data/models'
import { visibleViewportBounds } from '../../utils/floatingPanel'

export default function LivingBudgetPaymentHelp({mode}:{mode:LivingBudgetPaymentMode}) {
 const [open,setOpen]=useState(false),[style,setStyle]=useState<CSSProperties>({})
 const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null),hoveringPopup=useRef(false)
 const cancelClose=()=>{if(closeTimer.current!==null){clearTimeout(closeTimer.current);closeTimer.current=null}}
 const delayClose=()=>{
  cancelClose()
  closeTimer.current=setTimeout(()=>{closeTimer.current=null;if(document.activeElement!==trigger.current&&!hoveringPopup.current)setOpen(false)},180)
 }
 useEffect(()=>()=>cancelClose(),[])
 const trigger=useRef<HTMLButtonElement>(null),popup=useRef<HTMLDivElement>(null),id=useId()
 useLayoutEffect(()=>{
  if(!open){cancelClose();hoveringPopup.current=false;return}
  const position=()=>{
   const rect=trigger.current?.getBoundingClientRect();if(!rect)return
   const bounds=visibleViewportBounds(trigger.current?.closest('.phone-frame')??null)
   const width=Math.min(300,Math.max(1,bounds.right-bounds.left))
   if(popup.current)popup.current.style.width=`${width}px`
   const height=Math.min(popup.current?.getBoundingClientRect().height??200,bounds.bottom-bounds.top)
   setStyle({width,left:Math.max(bounds.left,Math.min(rect.right-width,bounds.right-width)),top:Math.max(bounds.top,Math.min(rect.bottom+8,bounds.bottom-height)),maxHeight:Math.max(1,bounds.bottom-bounds.top)})
  }
  const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!trigger.current?.contains(e.target)&&!popup.current?.contains(e.target))setOpen(false)}
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false)}}
  position();document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape,true)
  window.addEventListener('resize',position);window.addEventListener('scroll',position,true)
  window.visualViewport?.addEventListener('resize',position)
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape,true);window.removeEventListener('resize',position);window.removeEventListener('scroll',position,true);window.visualViewport?.removeEventListener('resize',position)}
 },[open])
 return <>
  <button ref={trigger} className="living-budget-payment-help" type="button" aria-label="예산 지급 방식 안내" aria-describedby={open?id:undefined} aria-expanded={open}
   onMouseEnter={()=>{cancelClose();setOpen(true)}} onFocus={()=>{cancelClose();setOpen(true)}} onClick={()=>{cancelClose();setOpen(true)}}
   onMouseLeave={e=>{if(!(e.relatedTarget instanceof Node)||!popup.current?.contains(e.relatedTarget))delayClose()}}
   onBlur={delayClose}>?</button>
  {open&&createPortal(<div ref={popup} id={id} className="living-budget-payment-tooltip" role="tooltip" style={style}
   onMouseEnter={()=>{hoveringPopup.current=true;cancelClose()}}
   onMouseLeave={e=>{hoveringPopup.current=false;if(!(e.relatedTarget instanceof Node)||!trigger.current?.contains(e.relatedTarget))delayClose()}}>
   <LivingBudgetPaymentInstructions mode={mode}/>
  </div>,document.body)}
 </>
}
