import { Children, isValidElement, useId, useLayoutEffect, useRef, useState, type ReactElement, type SelectHTMLAttributes } from 'react'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> & { onValueChange: (value: string) => void }
type Choice = ReactElement<{ value: string | number; disabled?: boolean; children?: React.ReactNode }>

// Keep the native control's form value and labels, but open an app-owned picker.
export default function AppSelect({ onValueChange, children, disabled, ...props }: Props) {
 const [open, setOpen] = useState(false)
 const trigger = useRef<HTMLSelectElement>(null)
 const dialog = useRef<HTMLDialogElement>(null)
 const id = useId()
 const options = Children.toArray(children).filter(isValidElement) as Choice[]
 const close = () => setOpen(false)
 useLayoutEffect(() => {
  if (!open) return
  if (disabled) { setOpen(false); return }
  const element = dialog.current
  element?.showModal()
  const selected = element?.querySelector<HTMLButtonElement>('[aria-selected="true"]:not(:disabled)')
  selected?.focus({ preventScroll: true })
  selected?.scrollIntoView?.({ block: 'nearest' })
  return () => { if (element?.open) element.close(); trigger.current?.focus({ preventScroll: true }) }
 }, [open, disabled])
 const show = () => { if (!disabled && !trigger.current?.matches(':disabled')) setOpen(true) }
 return <>
  <select {...props} ref={trigger} disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
   onChange={event => onValueChange(event.target.value)}
   onPointerDown={event => { event.preventDefault(); show() }}
   onClick={event => { event.preventDefault(); show() }}
   onKeyDown={event => { if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); show() } }}>
   {children}
  </select>
  {open && !disabled && <dialog ref={dialog} id={id} className="app-select-dialog" aria-label={props['aria-label'] ?? '카테고리 선택'}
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
    if(event.target!==event.currentTarget)return
    const rect=event.currentTarget.getBoundingClientRect()
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom){event.preventDefault();close()}
   }}>
   <div className="app-select-heading"><strong>{props['aria-label'] ?? '카테고리 선택'}</strong><button type="button" aria-label="선택창 닫기" onClick={close}>×</button></div>
   <div className="app-select-options" role="listbox" aria-label={props['aria-label'] ?? '카테고리 선택'}>
    {options.map(option=><button type="button" role="option" key={option.props.value} disabled={option.props.disabled}
     aria-selected={String(option.props.value)===String(props.value)}
     onClick={()=>{if(trigger.current?.matches(':disabled'))return;close();onValueChange(String(option.props.value))}}>
     <span>{option.props.children}</span><span aria-hidden="true">{String(option.props.value)===String(props.value)?'✓':''}</span>
    </button>)}
   </div>
  </dialog>}
 </>
}
