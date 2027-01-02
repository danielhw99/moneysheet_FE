import type { ReactNode } from 'react'
import Icon from '../../components/Icon'
import QueryStatus from '../../components/QueryStatus'
import type { MoneyRecord } from '../../data/models'
import { useDataQuery } from '../../data/useDataQuery'
import { recordValue } from '../../data/values'
import type { DailyRecordKind, RecordEntry, Screen } from '../../types/navigation'
import { signedWon, won } from '../../utils/money'
import HomeQuickAdd from './HomeQuickAdd'

type DayPanelProps = {
  date: string
  projected: boolean
  disabled: boolean
  go: (screen: Screen) => void
  openRecord?: (kind: DailyRecordKind, entry: RecordEntry) => void
}

function DayRecords({ date, projected, disabled, go, openRecord }: DayPanelProps) {
  const query = useDataQuery(`daily:${date}`, api => api.getDaily(date))
  const day = query.data
  if (query.loading || query.error || !day) return <QueryStatus {...query} />

  const group = (kind: DailyRecordKind, title: string, color: string, records: readonly MoneyRecord[]) => (
    <section className="day-records">
      <button type="button" className="day-records-heading" disabled={disabled} onClick={() => go(kind)}>
        <i className={`dot ${color}`} />{title}<span>{records.length}</span><Icon name="chevron" size={16}/>
      </button>
      {records.map(record => (
        <button type="button" key={record.id} className="day-record" disabled={disabled || !openRecord}
          onClick={() => openRecord?.(kind, { id: record.id })}>
          <span title={record.title}>{record.title}</span>
          <b className={record.direction === 'income' ? 'amount-income' : 'amount-expense'}>{signedWon(recordValue(record))}</b>
        </button>
      ))}
    </section>
  )
  return <>
    <section className="day-balance">
      <span>{projected ? '예상 여유비' : '여유비'}</span>
      <strong>{won(day.freeBalance)}원</strong>
      <span>생활 예산 <b>{won(day.livingBudgetAmount)}원</b></span>
    </section>
    {group('transactions', '내역', 'blue', day.transactions)}
    {group('fixed-pay', '고정지출', 'red', day.payments.map(({ record, itemName }) => ({ ...record, title: itemName })))}
    {group('memos', '미완료 메모', 'black', day.activeMemos)}
    {!day.transactions.length && !day.payments.length && !day.activeMemos.length && <p className="day-empty">표시할 기록이 없어요.</p>}
  </>
}

export default function DesktopDayPanel({ children, ...props }: DayPanelProps & { children: ReactNode }) {
  const { date, disabled, go, openRecord } = props
  const label = new Date(date + 'T12:00:00').toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
  return <aside className="day-panel" aria-label="선택한 날짜">
    <header>
      <h2 aria-live="polite"><time dateTime={date}>{label}</time></h2>
      <button type="button" disabled={disabled} onClick={() => go('daily')}>Daily 보기<Icon name="chevron" size={16}/></button>
    </header>
    <div className="day-panel-body" key={date}>
      <DayRecords {...props}/>
    </div>
    {openRecord && <HomeQuickAdd showLabel key={`quick-${date}`} date={date} disabled={disabled} onSelect={kind => openRecord(kind, 'new')}/>}
    {children}
  </aside>
}
