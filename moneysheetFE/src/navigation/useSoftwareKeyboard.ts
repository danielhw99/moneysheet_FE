import { useEffect, useState } from 'react'

const MIN_KEYBOARD_HEIGHT = 150
const MIN_KEYBOARD_RATIO = 0.2
const textInputTypes = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number'])

function acceptsKeyboard(element: Element | null): boolean {
 if (element instanceof HTMLInputElement) return !element.readOnly && !element.matches(':disabled') && textInputTypes.has(element.type)
 if (element instanceof HTMLTextAreaElement) return !element.readOnly && !element.matches(':disabled')
 return element instanceof HTMLElement && element.isContentEditable
}

/** Soft keyboards have no cross-browser open event. Combine editing focus with
 * a substantial height loss; address bars and hardware keyboards stay unaffected.
 * Both layout-resizing Chrome and visual-viewport-only browsers are supported.
 */
export default function useSoftwareKeyboard() {
 const [open, setOpen] = useState(false)
 useEffect(() => {
  const viewport = window.visualViewport
  const height = () => Math.min(window.innerHeight, viewport?.height ?? window.innerHeight)
  let baseline = height()
  let width = window.innerWidth
  let keyboard = false
  const update = () => {
   const current = height()
   // A different orientation has a different usable height. Do not compare it
   // against the portrait baseline or leave navigation permanently hidden.
   if (width !== window.innerWidth) {
    width = window.innerWidth
    baseline = current
    keyboard = false
   }
   const editing = acceptsKeyboard(document.activeElement)
   if (!editing && !keyboard) baseline = current
   baseline = Math.max(baseline, current)
   keyboard = (editing || keyboard) && baseline - current >= Math.max(MIN_KEYBOARD_HEIGHT, baseline * MIN_KEYBOARD_RATIO)
   setOpen(keyboard)
  }
  window.addEventListener('resize', update)
  viewport?.addEventListener('resize', update)
  document.addEventListener('focusin', update)
  document.addEventListener('focusout', update)
  return () => {
   window.removeEventListener('resize', update)
   viewport?.removeEventListener('resize', update)
   document.removeEventListener('focusin', update)
   document.removeEventListener('focusout', update)
  }
 }, [])
 return open
}
