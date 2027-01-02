import PromotionCarousel from '../promotions/PromotionCarousel'
import { useHorizontalSwipe, activateSwipeArrow } from '../../hooks/useHorizontalSwipe'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { HomeDayEntry } from '../../data/MoneySheetDataAccess'
import { useDataAccess } from '../../data/DataProvider'
import { useDataQuery } from '../../data/useDataQuery'
import QueryStatus from '../../components/QueryStatus'
import { won } from '../../utils/money'
import type { Screen, DailyRecordKind, RecordEntry } from '../../types/navigation'
import HomeQuickAdd from './HomeQuickAdd'
import DesktopDayPanel from './DesktopDayPanel'
import HomeMonthPicker from './HomeMonthPicker'
import Icon from '../../components/Icon'
import BottomNav from '../../components/BottomNav'
import { currentMonth, localDateValue } from '../../utils/date'

export function HomeMonthHeader({ month, changeMonth, disabled = false, onToday }: { month: string; changeMonth: (offset: number) => void; disabled?: boolean; onToday?: () => void }) {
  const [choosing, setChoosing] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (disabled) setChoosing(false) }, [disabled])
  const year = Number(month.slice(0, 4))
  const monthNumber = Number(month.slice(5))
  return <div className="month-head home-month-head">
    <button ref={trigger} type="button" className="month-picker home-month-picker" aria-label="연월 선택" aria-haspopup="dialog" aria-expanded={choosing && !disabled} disabled={disabled} onClick={() => setChoosing(true)}><span>{year}년 {monthNumber}월</span><span className="month-caret" aria-hidden="true">▾</span></button>
    <div className="home-month-arrows"><button className="icon-button" aria-label="이전 달" disabled={disabled} data-swipe-move="-1" onClick={() => changeMonth(-1)}><Icon name="back" /></button>
    <button className="icon-button flip" aria-label="다음 달" disabled={disabled || month >= currentMonth()} data-swipe-move="1" onClick={() => changeMonth(1)}><Icon name="back" /></button></div>
    {onToday && <button type="button" className="jump-today" disabled={disabled} onClick={onToday}>오늘</button>}
    {choosing && !disabled && <HomeMonthPicker key={month} month={month} disabled={disabled} trigger={trigger} changeMonth={changeMonth} close={() => setChoosing(false)}/>}
  </div>
}

const legend = [
  ['transaction', '내역', 'blue'], ['fixed', '고정지출', 'red'], ['free', '여유비', 'green'], ['memo', '메모', 'black'],
] as const

export default function Home({ go, month, changeMonth, selectedDate, selectDate, openRecord, openPatchNotes, showNavigation = true, desktop = false }: {
  desktop?: boolean;
  go: (s: Screen) => void; month: string; changeMonth: (offset: number) => void;
  selectedDate: string; selectDate: (date: string) => void;
  openPatchNotes?: (version:string)=>void; showNavigation?: boolean; openRecord?: (kind: DailyRecordKind, entry: RecordEntry) => void;
}) {
  const bannerFallback=useRef<HTMLElement>(null)
  const { pending } = useDataAccess()
  const swipe = useHorizontalSwipe({ disabled: pending, onSwipe: activateSwipeArrow })
  const [lastPicked, setLastPicked] = useState<string | null>(null)
  const [hiddenKinds, setHiddenKinds] = useState<HomeDayEntry['kind'][]>([])
  useEffect(() => { setLastPicked(null) }, [month])
  const activateDate = (date: string) => {
    if (pending) return
    if (lastPicked === date && selectedDate === date) go('daily')
    else { setLastPicked(date); selectDate(date) }
  }
  const query = useDataQuery(`home:${month}`, api => api.getHome(month))
  const summary = query.data
  const colors = { fixed: 'red', transaction: 'blue', free: 'green', memo: 'black' }
  const entryValue = (entry: HomeDayEntry) => entry.amount !== undefined ? `${entry.kind === 'transaction' && entry.amount > 0 ? '+' : ''}${won(entry.amount)}` : `${entry.count}건`
  const year = Number(month.slice(0, 4))
  const monthIndex = Number(month.slice(5)) - 1
  const firstWeekday = new Date(year, monthIndex, 1).getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const calendarDays = Array.from({ length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 }, (_, index) => index - firstWeekday + 1)
  const today = localDateValue(new Date())
  const blocked = pending || query.loading || !!query.error || !summary || selectedDate.slice(0, 7) !== month
  const promotion = <PromotionCarousel fallbackFocusRef={bannerFallback} disabled={pending} onOpenSettings={()=>go('display-settings')} onOpenRelease={openPatchNotes ?? (()=>go('patch-notes'))}/>
  return (
    <main ref={bannerFallback} tabIndex={-1} className="app-shell home-shell">
      <section className="screen-content home-content home-calendar-content swipe-surface" {...swipe}>
        <HomeMonthHeader month={month} changeMonth={changeMonth} disabled={pending} onToday={desktop ? () => { setLastPicked(null); selectDate(localDateValue(new Date())) } : undefined} />
        {!desktop && promotion}
        {query.error ? <QueryStatus {...query} /> : summary && query.loading ? <QueryStatus {...query} quietLoading /> : null}
        <div className="legend" role={desktop ? 'group' : undefined} aria-label={desktop ? '달력 표시 항목' : undefined}>
          {legend.map(([kind, label, color]) => {
            const content = <><i className={`dot ${color}`} />{label}</>
            if (!desktop) return <span key={kind}>{content}</span>
            const hidden = hiddenKinds.includes(kind)
            return <button type="button" key={kind} aria-pressed={!hidden} title={label + (hidden ? ' 표시' : ' 숨기기')}
              onClick={() => setHiddenKinds(hidden ? hiddenKinds.filter(item => item !== kind) : [...hiddenKinds, kind])}>{content}</button>
          })}
        </div>
        <div className="calendar" style={{ '--calendar-weeks': calendarDays.length / 7 } as CSSProperties}>
          {['일', '월', '화', '수', '목', '금', '토'].map((d, i) => <div className={`weekday ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}`} key={d}>{d}</div>)}
          {calendarDays.map((day, i) => {
            const valid = day > 0 && day <= daysInMonth
            const date = month + '-' + String(day).padStart(2, '0')
            const entries = valid ? summary?.days[day]?.entries.filter(entry => !desktop || !hiddenKinds.includes(entry.kind)) : undefined
            return (
              <button key={i} disabled={!valid || pending} aria-pressed={valid ? date === selectedDate : undefined} aria-label={valid ? [date, ...(entries?.map(entry => `${entry.label} ${entryValue(entry)}`) ?? [])].join(', ') : undefined} onClick={() => activateDate(date)} className={`day-cell ${valid && date === selectedDate ? 'selected' : ''} ${valid && date === today ? 'today' : ''}`}>
                <span className="day-number">{valid ? day : ''}</span>
                {entries && <span className="day-summary" aria-hidden="true">{entries.map((entry, index) => <span className="calendar-entry" data-kind={entry.kind} key={entry.label + index} title={`${entry.label} ${entryValue(entry)}`}><i className={`dot ${colors[entry.kind]}`} /><span className="calendar-entry-value">{entryValue(entry)}</span></span>)}</span>}
              </button>
            )
          })}
        </div>
        {!summary && query.loading && <div className="home-calendar-loading"><QueryStatus loading error="" retry={query.retry}/></div>}
      </section>
      {desktop
        ? <DesktopDayPanel date={selectedDate} projected={selectedDate > (summary?.asOfDate ?? today)} disabled={blocked} go={go} openRecord={openRecord}>{promotion}</DesktopDayPanel>
        : openRecord && <HomeQuickAdd key={selectedDate} date={selectedDate} disabled={blocked} onSelect={kind => openRecord(kind, 'new')}/>}
      {showNavigation && <BottomNav screen="home" go={go} />}
    </main>
  )
}
