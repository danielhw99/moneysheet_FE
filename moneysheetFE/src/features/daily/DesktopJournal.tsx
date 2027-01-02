import type { ReactNode } from 'react'
import ClearableInput from '../../components/ClearableInput'
import Icon from '../../components/Icon'
import QueryStatus from '../../components/QueryStatus'
import type { DailySummary } from '../../data/MoneySheetDataAccess'
import { useDataQuery } from '../../data/useDataQuery'
import { recordValue } from '../../data/values'
import type { DailyRecordKind, RecordEntry, Screen } from '../../types/navigation'
import { signedWon, won } from '../../utils/money'

type JournalProps = {
  summary?: DailySummary
  disabled: boolean
  go: (screen: Screen) => void
  open: (kind: DailyRecordKind, entry: RecordEntry) => void
  paymentLabel: (id?: string | null) => string
}

const directions = [['all', '전체'], ['expense', '지출'], ['income', '입금']] as const

export function DesktopLedger({ summary, disabled, go, open, paymentLabel, filter, setFilter, search, setSearch }: JournalProps & {
  filter: 'all' | 'expense' | 'income'
  setFilter: (filter: 'all' | 'expense' | 'income') => void
  search: string
  setSearch: (search: string) => void
}) {
  const income = useDataQuery('payment-methods:income', api => api.getPaymentMethods('income'))
  const categories = useDataQuery('categories:mainTransaction', api => api.getCategories({ scope: 'mainTransaction' }))
  const keyword = search.trim().toLowerCase()
  const rows = (summary?.transactions ?? [])
    .filter(item => filter === 'all' || item.direction === filter)
    .filter(item => item.title.toLowerCase().includes(keyword))
    .sort((a, b) => b.time.localeCompare(a.time))
  const total = rows.reduce((sum, row) => sum + recordValue(row), 0)
  return <section className="daily-ledger" aria-label="일별 거래 내역">
    <header className="journal-tools">
      <button type="button" className="journal-title" data-discard-input disabled={disabled} onClick={() => go('transactions')}>
        내역 <small>{rows.length}</small><Icon name="chevron" size={16}/>
      </button>
      <div className="journal-search">
        <svg className="icon" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <ClearableInput aria-label="내용 검색" placeholder="내용 검색" value={search} onChange={e => setSearch(e.target.value)} onClear={() => setSearch('')}/>
      </div>
      <div className="journal-filter" role="group" aria-label="입출금 필터">
        {directions.map(([key, name]) => <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>{name}</button>)}
      </div>
    </header>
    {income.error && <QueryStatus {...income}/>}
    {categories.error && <QueryStatus {...categories}/>}
    <div className="journal-scroll">
      <div className="journal-line journal-columns" aria-hidden="true"><span>시간</span><span>내용</span><span>수단</span><span>금액</span></div>
      {rows.map(item => {
        const method = item.direction === 'expense' ? paymentLabel(item.paymentMethodId)
          : income.loading ? '…' : income.error ? '확인 실패' : income.data?.find(m => m.id === item.paymentMethodId)?.name ?? '미지정'
        const category = categories.data?.find(c => c.id === item.categoryId)?.name ?? '미분류'
        return <button className="journal-line journal-item" type="button" key={item.id} disabled={disabled}
          onClick={() => open('transactions', { id: item.id })}>
          <time>{item.time}</time>
          <span><b title={item.title}>{item.title}</b><small>{category}</small></span>
          <span>{method}</span>
          <strong className={item.direction === 'income' ? 'amount-income' : 'amount-expense'}>{signedWon(recordValue(item))}</strong>
        </button>
      })}
      {summary && !rows.length && <p className="journal-empty">{keyword || filter !== 'all' ? '조건에 맞는 내역이 없어요.' : '아직 내역이 없어요. 내역 추가로 첫 기록을 남겨 보세요.'}</p>}
    </div>
    {summary && <footer className="journal-totals">
      <span>{keyword ? '검색 결과' : filter === 'expense' ? '지출' : filter === 'income' ? '입금' : '내역'} {rows.length}건</span>
      <span>합계 <strong className={total > 0 ? 'amount-income' : total < 0 ? 'amount-expense' : undefined}>{signedWon(total)}</strong></span>
    </footer>}
  </section>
}

export function DailySideLists({ summary, disabled, go, open, paymentLabel, remaining, complete, children }: JournalProps & {
  remaining?: number
  complete: (id: string) => void
  children: ReactNode
}) {
  const heading = (kind: 'memos' | 'fixed-pay', name: string, count: number | undefined, action: string) => (
    <header className="journal-tools">
      <button type="button" className="journal-title" data-discard-input disabled={disabled} onClick={() => go(kind)}>
        {name} <small>{count}</small><Icon name="chevron" size={16}/>
      </button>
      <button type="button" className="journal-add" disabled={disabled} onClick={() => open(kind, 'new')}>
        <Icon name="plus" size={16}/>{action}
      </button>
    </header>
  )
  return <aside className="journal-side" aria-label="메모와 고정지출">
    <section>
      {heading('memos', '미완료 메모', summary?.activeMemos.length, '메모 추가')}
      {summary?.activeMemos.map(item => <div className="journal-memo" key={item.id}>
        <button type="button" role="checkbox" aria-label={item.title + ' 완료'} aria-checked={false} disabled={disabled} onClick={() => complete(item.id)}/>
        <button type="button" className="journal-row" disabled={disabled} onClick={() => open('memos', { id: item.id })}>
          <span>{item.title}<small>{item.date.slice(5).replace('-', '/')} · {item.time}</small></span>
          <b className={item.direction === 'income' ? 'amount-income' : 'amount-expense'}>{signedWon(recordValue(item))}</b>
        </button>
      </div>)}
      {summary && !summary.activeMemos.length && <p className="journal-empty">미완료 메모가 없어요.</p>}
    </section>
    <section>
      {heading('fixed-pay', '고정지출', summary?.payments.length, '지급 기록')}
      <div className="journal-remaining">월 고정비 잔액 <b>{remaining === undefined ? '—' : won(remaining) + '원'}</b></div>
      {summary?.payments.map(({ record, itemName, complete, remaining }) =>
        <button type="button" className="journal-row" disabled={disabled} key={record.id} onClick={() => open('fixed-pay', { id: record.id })}>
          <span>{itemName}<small>{complete ? '지급 완료' : `잔여 ${won(remaining)}원`} · {paymentLabel(record.paymentMethodId)}</small></span>
          <b className="amount-expense">{won(record.amount)}원</b>
        </button>)}
      {summary && !summary.payments.length && <p className="journal-empty">이날 지급한 고정지출이 없어요.</p>}
    </section>
    {children}
  </aside>
}
