import AppSelect from '../../components/AppSelect'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { currentMonth } from '../../utils/date'
import { visibleViewportBounds } from '../../utils/floatingPanel'

const MIN_YEAR = 2026

export default function HomeMonthPicker({ month, disabled, changeMonth, close, trigger }: { month: string; disabled: boolean; changeMonth: (offset: number) => void; close: () => void; trigger: RefObject<HTMLButtonElement | null> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const [monthNumber, setMonthNumber] = useState(Number(month.slice(5)))
  const [placement, setPlacement] = useState<React.CSSProperties>({top:76})
  const latest = currentMonth(), latestYear = Number(latest.slice(0, 4)), latestMonth = Number(latest.slice(5))
  const valid = Number.isInteger(year) && year >= MIN_YEAR && year <= latestYear && monthNumber >= 1 && monthNumber <= 12 && (year < latestYear || monthNumber <= latestMonth)
  useLayoutEffect(() => {
    const element = dialog.current
    const position = () => {
      const bounds = visibleViewportBounds(trigger.current?.closest('.phone-frame') ?? null)
      const top = Math.max(bounds.top + 8, Math.min((trigger.current?.getBoundingClientRect().bottom ?? 64) + 12, bounds.bottom - 192))
      setPlacement({top,left:(bounds.left+bounds.right)/2,maxHeight:Math.max(0,bounds.bottom-top-8),maxWidth:Math.max(0,bounds.right-bounds.left-16)})
    }
    position()
    element?.showModal()
    window.addEventListener('resize', position)
    window.visualViewport?.addEventListener('resize', position)
    window.visualViewport?.addEventListener('scroll', position)
    return () => { window.removeEventListener('resize', position); window.visualViewport?.removeEventListener('resize', position); window.visualViewport?.removeEventListener('scroll', position); if (element?.open) element.close(); trigger.current?.focus({ preventScroll: true }) }
  }, [trigger])
  const move = () => {
    if (disabled || !valid) return
    const offset = (year - Number(month.slice(0, 4))) * 12 + monthNumber - Number(month.slice(5))
    close()
    if (offset !== 0) changeMonth(offset)
  }
  return <dialog ref={dialog} className="month-picker-dialog" style={placement} aria-labelledby="month-picker-title"
    onCancel={event => { event.preventDefault(); close() }}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); close() } }}
    onClick={event => {
      if (event.target !== event.currentTarget) return
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close()
    }}>
    <form autoComplete="off" onSubmit={event => { event.preventDefault(); move() }}>
      <h2 id="month-picker-title">연월 선택</h2>
      <div className="month-picker-columns">
        <label><span>연도</span><AppSelect autoFocus aria-label="연도" value={year} disabled={disabled} onValueChange={value => {
          const next = Number(value)
          setYear(next)
          if (next === latestYear && monthNumber > latestMonth) setMonthNumber(latestMonth)
        }}>{Array.from({ length: Math.max(0, latestYear - MIN_YEAR + 1) }, (_, index) => latestYear - index).map(value => <option key={value} value={value}>{value}년</option>)}</AppSelect></label>
        <label><span>월</span><AppSelect aria-label="월" value={monthNumber} disabled={disabled} onValueChange={value => setMonthNumber(Number(value))}>
          {Array.from({ length: 12 }, (_, index) => index + 1).map(value => <option key={value} value={value} disabled={year === latestYear && value > latestMonth}>{value}월</option>)}
        </AppSelect></label>
      </div>
      <div className="form-actions"><button type="button" className="secondary-button" onClick={close}>취소</button><button type="submit" className="primary-button" disabled={disabled || !valid}>이동</button></div>
    </form>
  </dialog>
}
