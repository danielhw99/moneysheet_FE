import { useEffect, useId, useRef, useState, type InputHTMLAttributes } from 'react'

import {InputClearControl} from './ClearableInput'

const validAmountFormat = /^(?:\d+|\d{1,3}(?:,\d{3})+)$/
const commaCount = (value: string) => (value.match(/,/g) ?? []).length
const formatDigits = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode'> & {
  value?: string; defaultValue?: string; onValueChange?: (value: string) => void; clearable?:boolean; clearLabel?:string; unit?:string;
}

// Keep amounts as text to preserve integer precision and validate them at save boundaries.
export default function MoneyInput({ clearable=true,clearLabel,unit='원', value, defaultValue = '', onValueChange, onBlur, onPaste, ...props }: Props) {
  const unitId = useId()
  const description = [props['aria-describedby'], unit ? unitId : undefined].filter(Boolean).join(' ') || undefined
  const [localValue, setLocalValue] = useState(defaultValue)
  const inputRef = useRef<HTMLInputElement>(null)
  const collapsedBeforeEdit = useRef(false)
  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    const captureSelection = () => { collapsedBeforeEdit.current = input.selectionStart === input.selectionEnd }
    input.addEventListener('beforeinput', captureSelection)
    input.addEventListener('keydown', captureSelection)
    return () => {
      input.removeEventListener('beforeinput', captureSelection)
      input.removeEventListener('keydown', captureSelection)
    }
  }, [])
  const update = (next: string) => {
    if (!/^[\d,]*$/.test(next)) return
    if (value === undefined) setLocalValue(next)
    onValueChange?.(next)
  }
  const input = <input autoComplete="off" {...props} aria-describedby={description} ref={inputRef} type="text" inputMode="numeric" value={value ?? localValue}
    onChange={event => {
      const input = event.currentTarget, raw = input.value, previous = value ?? localValue
      if (!/^[\d,]*$/.test(raw)) return
      // Existing grouping can become uneven during digit edits; newly mistyped commas remain invalid.
      const regroup = raw === '' || validAmountFormat.test(raw) ||
        (validAmountFormat.test(previous) && commaCount(raw) <= commaCount(previous))
      if (!regroup) { update(raw); return }
      let digits = raw.replace(/,/g, '')
      let beforeCaret = raw.slice(0, input.selectionStart ?? raw.length).replace(/,/g, '').length
      const inputType = (event.nativeEvent as InputEvent).inputType
      if (collapsedBeforeEdit.current && digits === previous.replace(/,/g, '') && raw.length < previous.length &&
        (inputType === 'deleteContentBackward' || inputType === 'deleteContentForward')) {
        const index = inputType === 'deleteContentBackward' ? beforeCaret - 1 : beforeCaret
        if (index >= 0 && index < digits.length) {
          digits = digits.slice(0, index) + digits.slice(index + 1)
          if (inputType === 'deleteContentBackward') beforeCaret--
        }
      }
      const formatted = formatDigits(digits)
      let caret = 0, seen = 0
      while (caret < formatted.length && seen < beforeCaret) {
        if (formatted[caret] !== ',') seen++
        caret++
      }
      update(formatted)
      input.value = formatted
      input.setSelectionRange(caret, caret)
    }}
    onPaste={event => {
      onPaste?.(event)
      // Reject invalid pastes rather than turning e.g. 1.5 into 15 or -100 into 100.
      if (!validAmountFormat.test(event.clipboardData.getData('text'))) event.preventDefault()
    }}
    onBlur={event => {
      if (!validAmountFormat.test(event.target.value)) { onBlur?.(event); return }
      update(formatDigits(event.target.value.replace(/,/g, '')))
      onBlur?.(event)
    }} />
  return <>{clearable?<InputClearControl inputRef={inputRef} value={value??localValue} onClear={()=>update('')} clearLabel={clearLabel??'금액 지우기'} unit={unit}>{input}</InputClearControl>:input}{unit && <span id={unitId} hidden>금액 단위: {unit}</span>}</>
}
