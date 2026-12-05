import { Children, isValidElement, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactElement } from 'react'
import { createPortal } from 'react-dom'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> & {
 value?: string | number
 required?: boolean
 onValueChange: (value: string) => void
}
type Choice = ReactElement<{ value: string | number; disabled?: boolean; children?: React.ReactNode }>

export default function AppSelect({ onValueChange, children, disabled, value, name, required, className, ...props }: Props) {
 const [open, setOpen] = useState(false)
 const trigger = useRef<HTMLButtonElement>(null)
 const dialog = useRef<HTMLDialogElement>(null)
 const id = useId()
 const options = Children.toArray(children).filter(isValidElement) as Choice[]
 const selected = options.find(option => String(option.props.value) === String(value)) ?? options[0]
 const close = () => setOpen(false)
 useLayoutEffect(() => {
  if (!open) return
  if (disabled) { setOpen(false); return }
  const element = dialog.current
  element?.showModal()
  const chosen = element?.querySelector<HTMLButtonElement>('[aria-selected="true"]:not(:disabled)')
  chosen?.focus({ preventScroll: true })
  chosen?.scrollIntoView?.({ block: 'nearest' })
  return () => {
   if (element?.open) element.close()
   if (trigger.current?.isConnected && !trigger.current.matches(':disabled')) trigger.current.focus({ preventScroll: true })
  }
 }, [open, disabled])
 const show = () => { if (!disabled && !trigger.current?.matches(':disabled')) setOpen(true) }
 return <>
  {name && <input type="hidden" name={name} value={value ?? ''} disabled={disabled} />}
  <button {...props} type="button" ref={trigger} className={`app-select-trigger ${className ?? ''}`} disabled={disabled}
   value={value} role="combobox" aria-required={required || undefined} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
   onClick={event => { event.preventDefault(); show() }}
   onKeyDown={event => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); show() } }}>
   <span>{selected?.props.children}</span><span aria-hidden="true">▾</span>
  </button>
  {open && !disabled && createPortal(<dialog ref={dialog} id={id} className="app-select-dialog" aria-label={props['aria-label'] ?? '카테고리 선택'}
   onClose={close}
   onCancel={event => { event.preventDefault(); close() }}
   onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() }
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return
    event.preventDefault()
    const items=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)'))
    const index=items.indexOf(document.activeElement as HTMLButtonElement)
    const next=event.key==='Home'?0:event.key==='End'?items.length-1:Math.max(0,Math.min(items.length-1,index+(event.key==='ArrowDown'?1:-1)))
    items[next]?.focus()
   }}
   onClick={event => {
    // A portal is outside the label in the DOM, but React events still bubble to its parent.
    event.preventDefault()
    event.stopPropagation()
    if(event.target!==event.currentTarget)return
    const rect=event.currentTarget.getBoundingClientRect()
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)close()
   }}>
   <div className="app-select-heading"><strong>{props['aria-label'] ?? '카테고리 선택'}</strong><button type="button" aria-label="선택창 닫기" onClick={close}>×</button></div>
   <div className="app-select-options" role="listbox" aria-label={props['aria-label'] ?? '카테고리 선택'}>
    {options.map(option=><button type="button" role="option" data-value={String(option.props.value)} key={option.props.value} disabled={option.props.disabled}
     aria-selected={String(option.props.value)===String(value)}
     onClick={()=>{if(trigger.current?.matches(':disabled'))return;close();onValueChange(String(option.props.value))}}>
     <span>{option.props.children}</span><span aria-hidden="true">{String(option.props.value)===String(value)?'✓':''}</span>
    </button>)}
   </div>
  </dialog>, document.body)}
 </>
}
