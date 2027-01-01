import {useRef,useState,useImperativeHandle,useId,useLayoutEffect,type InputHTMLAttributes,type ReactNode,type Ref,type RefObject} from 'react'
import './clearable-input.css'

type ControlProps={children:ReactNode;inputRef:RefObject<HTMLInputElement|null>;value:string;onClear:()=>void;clearLabel?:string;trailingAction?:ReactNode;unit?:string;trailingSpace?:boolean}
export function InputClearControl({children,inputRef,value,onClear,clearLabel='입력 내용 지우기',trailingAction,unit,trailingSpace}:ControlProps){
 const [composing,setComposing]=useState(false)
 const labelId=useId()
 useLayoutEffect(()=>{
  const input=inputRef.current
  if(!input||input.hasAttribute('aria-label')||input.hasAttribute('aria-labelledby'))return
  const label=input.closest('label')?.querySelector(':scope > span')
  if(!label)return
  const previousId=label.id
  if(!previousId)label.id=labelId
  input.setAttribute('aria-labelledby',label.id)
  return()=>{if(input.getAttribute('aria-labelledby')===(previousId||labelId))input.removeAttribute('aria-labelledby');if(!previousId&&label.id===labelId)label.removeAttribute('id')}
 },[inputRef,labelId])
 return <div className="clearable-input" data-has-trailing={!!trailingAction||!!trailingSpace} data-has-unit={!!unit} data-has-clear={value!==''} onCompositionStart={()=>setComposing(true)} onCompositionEnd={()=>setComposing(false)}>
  {children}
  {unit&&<span className="input-unit" aria-hidden="true">{unit}</span>}
  {value!==''&&<button type="button" className="input-clear-button" aria-label={clearLabel} disabled={composing} onPointerDown={event=>event.preventDefault()} onClick={event=>{
   event.preventDefault()
   const input=inputRef.current
   if(!input||input.matches(':disabled')||input.readOnly||composing)return
   onClear();input.focus({preventScroll:true})
  }}><svg aria-hidden="true" viewBox="0 0 20 20" width="10" height="10"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="m7 7 6 6m0-6-6 6" fill="none" stroke="var(--background)" strokeWidth="1.6" strokeLinecap="round"/></svg></button>}
  {trailingAction&&<div className="input-trailing-action">{trailingAction}</div>}
 </div>
}
type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'defaultValue'|'children'> & {value:string;onClear:()=>void;clearLabel?:string;trailingAction?:ReactNode;trailingSpace?:boolean;ref?:Ref<HTMLInputElement>}
// Controlled callers own the value, validation and dirty state, including when clearing.
export default function ClearableInput({value,onClear,clearLabel,trailingAction,trailingSpace,ref,...props}:Props){
 const inputRef=useRef<HTMLInputElement>(null)
 useImperativeHandle(ref,()=>inputRef.current!)
 return <InputClearControl value={value} onClear={onClear} inputRef={inputRef} clearLabel={clearLabel} trailingAction={trailingAction} trailingSpace={trailingSpace}><input autoComplete="off" {...props} value={value} ref={inputRef}/></InputClearControl>
}
