import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export default function Toast({message,variant,children}:{message:string;variant:'success'|'failure';children?:ReactNode}) {
 const element = useRef<HTMLParagraphElement>(null)
 const [host,setHost] = useState<HTMLDialogElement | null>(null)
 useLayoutEffect(() => {
  if (!message) { setHost(null); return }
  const update = () => {
   const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]')
   setHost(dialogs.item(dialogs.length - 1))
  }
  update()
  const observer = new MutationObserver(update)
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
  return () => observer.disconnect()
 },[message])
 useEffect(() => {
  const node = element.current
  if (!message || !node?.showPopover) return
  try { node.showPopover() } catch { /* Inline status remains available. */ }
  return () => { try { node.hidePopover() } catch { /* Removed during unmount. */ } }
 },[message,host])
 if (!message) return null
 // A modal makes outside elements inert, including a separate top-layer popover.
 const content = <p ref={element} popover={typeof HTMLElement.prototype.showPopover === 'function' ? 'manual' : undefined} className="app-toast" data-variant={variant} role="status" aria-label="알림" aria-live="polite">{message}{children}</p>
 return host ? createPortal(content,host) : content
}
