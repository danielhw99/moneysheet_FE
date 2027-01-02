import { DailySideLists, DesktopLedger } from './DesktopJournal'
import PromotionCarousel from '../promotions/PromotionCarousel'
import { useHorizontalSwipe, activateSwipeArrow } from '../../hooks/useHorizontalSwipe'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import LoadingSpinner from '../../components/LoadingSpinner'
import MoneyInput from '../../components/MoneyInput'
import { useEffect, useRef, useState } from 'react'
import type { Screen, DailyRecordKind, RecordEntry } from '../../types/navigation'
import { useDataAccess, errorMessage } from '../../data/DataProvider'
import { useBudgetQuery, useDataQuery } from '../../data/useDataQuery'
import { recordValue } from '../../data/values'
import { won, signedWon } from '../../utils/money'
import Icon from '../../components/Icon'
import Header from '../../components/Header'
import BottomNav from '../../components/BottomNav'
import MiniList from '../../components/MiniList'
import QueryStatus from '../../components/QueryStatus'
import { currentMonth, localDateValue } from '../../utils/date'

const BALANCE_COLLAPSED_KEY = 'moneysheet:daily-balance-collapsed:v1'

function readBalanceCollapsed() {
  try {
    return localStorage.getItem(BALANCE_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

type DailyProps = {
  go: (screen: Screen) => void
  date: string
  changeDate?: (date: string) => void
  openRecord?: (kind: DailyRecordKind, entry: RecordEntry) => void
  openPatchNotes?: (version: string) => void
  showNavigation?: boolean
  desktop?: boolean
  editor?: React.ReactNode
}

export default function Daily({ go, date, changeDate, openRecord, openPatchNotes, showNavigation = true, desktop = false, editor }: DailyProps) {
  const bannerFallback=useRef<HTMLElement>(null)
  const { pending, mutate, notifyRecordSave } = useDataAccess()
  const swipe = useHorizontalSwipe({ disabled: pending || !!editor, onSwipe: activateSwipeArrow })
  const query = useDataQuery(`daily:${date}`, api => api.getDaily(date))
  const [actionError, setActionError] = useState('')
  const [filter, setFilter] = useState<'all' | 'expense' | 'income'>('all')
  const [search, setSearch] = useState('')
  const [balanceCollapsed, setBalanceCollapsed] = useState(readBalanceCollapsed)
  const livingBudgetSettings=useBudgetQuery(date.slice(0,7))
  const paymentMethods = useDataQuery('payment-methods:expense', api => api.getPaymentMethods('expense'))
  const paymentLabel = (id?: string | null) => {
    if (paymentMethods.loading) return '결제수단 불러오는 중…'
    if (paymentMethods.error) return '결제수단 확인 실패'
    if (!paymentMethods.data) return '결제수단 확인 중…'
    return id ? (paymentMethods.data.find(method => method.id === id)?.name ?? '미지정') : '미지정'
  }
  const toggleBalanceCollapsed = () => {
    setBalanceCollapsed(previous => {
      const next = !previous
      try { localStorage.setItem(BALANCE_COLLAPSED_KEY, String(next)) } catch { /* ignore */ }
      return next
    })
  }
  const summary = query.data
  const open = (kind: DailyRecordKind, entry: RecordEntry) => {
    if (pending || query.loading || !!query.error) return
    if (openRecord) openRecord(kind, entry)
    else go(kind)
  }
  const toggleMemo = async (id: string) => {
    setActionError('')
    try { await mutate(api => api.completeMemo(date.slice(0, 7), id, date)); notifyRecordSave(true) } catch (error) { notifyRecordSave(false); setActionError(errorMessage(error)) }
  }
  const adjacentDate = (offset: number) => {
    const next = new Date(date + 'T12:00:00')
    next.setDate(next.getDate() + offset)
    return localDateValue(next)
  }
  const moveDate = (offset: number) => {
    const next = adjacentDate(offset)
    if (!pending && next.slice(0, 7) <= currentMonth()) changeDate?.(next)
  }
  const dateHeader = <><Header title="Daily" onBack={editor ? undefined : () => go('home')} /><div className="date-strip">
    <button type="button" disabled={!!editor || pending || !changeDate} aria-label="이전 날짜" data-swipe-move="-1" onClick={() => moveDate(-1)}><Icon name="back" size={17} /></button>
    <strong>{new Date(date + 'T12:00:00').toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long' })}</strong>
    <button type="button" className="flip" disabled={!!editor || pending || !changeDate || adjacentDate(1).slice(0, 7) > currentMonth()} aria-label="다음 날짜" data-swipe-move="1" onClick={() => moveDate(1)}><Icon name="back" size={17} /></button>
    {desktop && <button type="button" className="jump-today" disabled={!!editor || pending || !changeDate} onClick={() => changeDate?.(localDateValue(new Date()))}>오늘</button>}
  </div></>
  const summaryBlocked = query.loading || !!query.error || !summary
  const dayTransactions = summary?.transactions ?? [], activeMemos = summary?.activeMemos ?? [], dayPayments = summary?.payments ?? []
  const journal = { summary: summaryBlocked ? undefined : summary, disabled: pending || summaryBlocked || !!editor, go, open, paymentLabel }
  const remaining = livingBudgetSettings.loading || livingBudgetSettings.error ? undefined : livingBudgetSettings.data?.items.reduce((sum, item) => sum + item.remaining, 0)
  const promotion = <PromotionCarousel fallbackFocusRef={bannerFallback} placement="daily" disabled={pending} onOpenSettings={()=>go('display-settings')} onOpenRelease={openPatchNotes ?? (()=>go('patch-notes'))}/>
  const transactionsNet = dayTransactions.reduce((sum, item) => sum + recordValue(item), 0)
  return (
    <main ref={bannerFallback} tabIndex={-1} className="app-shell daily-shell">
      <section hidden={!!editor && !desktop} className="screen-content daily-content swipe-surface" {...swipe}>
        {desktop ? <div className="journal-header">
          {dateHeader}
          <button type="button" className="journal-add" disabled={journal.disabled} onClick={() => open('transactions', 'new')}><Icon name="plus" size={18}/>내역 추가</button>
        </div> : dateHeader}
        <QueryStatus {...query} quietLoading />
        <QueryStatus loading={false} error={livingBudgetSettings.error} retry={livingBudgetSettings.retry} />
        {desktop && paymentMethods.error && <QueryStatus {...paymentMethods}/>}
        {actionError && <p className="query-status" role="alert">{actionError}</p>}
        <div className="journal-summary">
        <section inert={!!editor} className={`balance-card${balanceCollapsed ? ' collapsed' : ''}`}>
          <div className="main-balance">
            <span>{balanceCollapsed ? '신용카드 사용' : '계산 잔액'}</span>
            <div className="main-balance-actions">
              {!balanceCollapsed && <strong>{summaryBlocked ? '—' : `${won(summary.mainBalance)}원`}</strong>}
              <button
                type="button"
                className="balance-toggle"
                aria-expanded={!balanceCollapsed}
                aria-controls="daily-balance-body"
                aria-label={balanceCollapsed ? '계산 잔액 펼치기' : '계산 잔액 접기'}
                onClick={toggleBalanceCollapsed}
              >
                {balanceCollapsed ? '+' : '-'}
              </button>
            </div>
          </div>
          <div id="daily-balance-body" hidden={balanceCollapsed}>
            <BalanceCheck key={date} date={date} summaryBlocked={summaryBlocked} />
          </div>
        </section>
        <section className="budget-pair">
          <div><span>{desktop ? '여유비' : '오늘 여유비'}</span><strong>{summaryBlocked ? '—' : `${won(summary.freeBalance)}원`}</strong></div>
          {livingBudgetSettings.loading
            ? <div><span role="status">생활 예산 설정 확인 중…</span></div>
            : livingBudgetSettings.error ? <div><span>생활 예산 설정 확인 실패</span></div>
            : livingBudgetSettings.data && <div><span>{desktop ? '생활 예산' : '오늘 생활 예산'}</span><strong>{summaryBlocked ? '—' : `${won(summary.livingBudgetAmount)}원`}</strong></div>}
        </section>
        </div>
        {!summaryBlocked&&date<summary.livingBudgetStartDate&&<p className="form-help">생활 예산 시작일({summary.livingBudgetStartDate}) 이전이라 오늘 생활 예산은 0원이에요. 내역·메모·실제 잔액은 기록할 수 있어요.</p>}
        {desktop || editor ? <DesktopLedger {...journal} filter={filter} setFilter={setFilter} search={search} setSearch={setSearch}/> : <>
        <div className="split-panels">
          <MiniList title="내역" tone="transactions" onOpen={() => go('transactions')} addLabel="내역 추가" addDisabled={summaryBlocked || pending} onAdd={() => open('transactions', 'new')}
            summary={<span className="panel-heading-total"><span>총 금액</span><strong data-testid="daily-transactions-total" className={!summaryBlocked && transactionsNet !== 0 ? (transactionsNet > 0 ? 'amount-income' : 'amount-expense') : undefined}>{summaryBlocked ? '—' : signedWon(transactionsNet)}</strong></span>}>
            {!summaryBlocked && dayTransactions.length === 0 && <p className="record-empty">해당 날짜의 내역이 없습니다.</p>}{dayTransactions.map(item => <button disabled={summaryBlocked || pending} className="compact-row" key={item.id} onClick={() => open('transactions', { id: item.id })}><span className="truncate">{item.title}</span><b className={item.direction === 'income' ? 'amount-income' : 'amount-expense'}>{signedWon(recordValue(item))}</b></button>)}
          </MiniList>
          <MiniList title="메모" tone="memos" onOpen={() => go('memos')} addLabel="메모 추가" addDisabled={summaryBlocked || pending} onAdd={() => open('memos', 'new')}>
            {!summaryBlocked && activeMemos.length === 0 && <p className="record-empty">미완료 메모가 없습니다.</p>}
            {activeMemos.map(item => <div className="memo-row" key={item.id}><button className="checkbox" role="checkbox" aria-checked={false} aria-label={`${item.title} 완료`} disabled={pending || query.loading || !!query.error} onClick={() => void toggleMemo(item.id)} /><button className="memo-main" onClick={() => open('memos', { id: item.id })}><span className="truncate">{item.title}</span><b className={item.direction==='income'?'amount-income':'amount-expense'}>{signedWon(recordValue(item))}</b></button></div>)}
          </MiniList>
        </div>
        <div className="daily-fixed-area"><section className="fixed-panel" data-tone="fixed">
          <button className="panel-heading" onClick={() => go('fixed-pay')}><strong>고정지출</strong><span className="fixed-heading-summary"><small>고정비 잔액 <b data-testid="monthly-fixed-remaining">{remaining === undefined ? '—' : won(remaining) + '원'}</b></small><Icon name="chevron" size={17} /></span></button>
          <div className="fixed-scroll">
            {paymentMethods.error && <QueryStatus loading={false} error={paymentMethods.error} retry={paymentMethods.retry} />}
            {!summaryBlocked && dayPayments.length === 0 && <p className="record-empty">해당 날짜의 지급 기록이 없습니다.</p>}
            {dayPayments.map(payment => <button className="fixed-row" key={payment.record.id} onClick={() => open('fixed-pay', { id: payment.record.id })}><span><b>{payment.itemName}</b><small className={payment.complete ? 'complete' : ''}>{payment.complete ? '지급 완료' : `잔여 ${won(payment.remaining)}원`} · {paymentLabel(payment.record.paymentMethodId)}</small></span><strong className="amount-expense">{won(payment.record.amount)}원</strong></button>)}
          </div>
          <button type="button" className="panel-add secondary-button" disabled={summaryBlocked || pending} onClick={() => open('fixed-pay', 'new')}><Icon name="plus" size={16} />지급 기록</button>
        </section>{promotion}</div>
        </>}
      </section>
      {editor ?? (desktop && <DailySideLists {...journal} complete={toggleMemo} remaining={remaining}>
        {promotion}
      </DailySideLists>)}
      {showNavigation && <BottomNav screen="daily" go={go} />}
    </main>
  )
}

function BalanceCheck({ date, summaryBlocked }: { date: string; summaryBlocked: boolean }) {
 const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date())
 if (date > today) return <BalanceCheckForm date={date} initial={{date,actualBalance:null,locked:true}} loading={false} blocked={true} queryFailed={false} future={true}/>
 return <SavedBalanceCheck date={date} summaryBlocked={summaryBlocked}/>
}

function SavedBalanceCheck({ date, summaryBlocked }: { date: string; summaryBlocked: boolean }) {
 const query = useDataQuery(`balance-check:${date}`, api => api.getBalanceCheck(date))
 return <><QueryStatus loading={false} error={query.error} retry={query.retry} /><BalanceCheckForm key={date} date={date} initial={query.data ?? {date,actualBalance:null,locked:true}} loading={query.loading} queryFailed={!!query.error} blocked={summaryBlocked || query.loading || !!query.error || !query.data} /></>
}

function BalanceCheckForm({ date, initial, blocked, loading, queryFailed, future = false }: { date: string; initial: import('../../data/MoneySheetDataAccess').DailyBalanceCheck; blocked: boolean; loading:boolean; queryFailed: boolean; future?: boolean }) {
 const { mutate, pending } = useDataAccess()
 const [amount, setAmount] = useState(initial.actualBalance === null ? '' : won(initial.actualBalance))
 const [locked, setLocked] = useState(initial.locked)
 const [dirty, setDirty] = useState(false)
  useUnsavedChanges(dirty)
 const [saving, setSaving] = useState(false)
 const [error, setError] = useState('')
 useEffect(() => {
  if (dirty || loading || saving || queryFailed) return
  setAmount(initial.actualBalance === null ? '' : won(initial.actualBalance))
  setLocked(initial.locked)
 }, [initial, dirty, loading, pending, saving, queryFailed])
 const toggle = async () => {
  if (blocked || pending || saving) return
  setSaving(true)
  setError('')
  try {
   if (amount !== '' && !/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(amount)) throw new Error('금액의 쉼표 위치를 확인해 주세요.')
   const actualBalance = amount === '' ? null : Number(amount.replace(/,/g, ''))
   if (actualBalance !== null && (!Number.isSafeInteger(actualBalance) || actualBalance < 0 || actualBalance > 9999999999)) throw new Error('실제 잔액은 0~9,999,999,999원으로 입력해 주세요.')
   const saved = await mutate(api => api.saveBalanceCheck(date, { actualBalance, locked: !locked }))
   setAmount(saved.actualBalance === null ? '' : won(saved.actualBalance))
   setLocked(saved.locked)
   setDirty(false)
  } catch (e) { setError(errorMessage(e)) }
  finally { setSaving(false) }
 }
 return <>
  <div className="account-balance">
   <label><span>체크카드 계좌 잔액</span><span className="balance-amount-field">{loading && <LoadingSpinner/>}<MoneyInput aria-label="체크카드 계좌 잔액" disabled={locked || pending || saving || blocked} value={amount} onValueChange={value => { setAmount(value); setDirty(true) }} aria-busy={loading} placeholder={loading ? '불러오는 중…' : '미입력'} /></span></label>
   <button type="button" className={locked ? 'lock-button locked' : 'lock-button'} disabled={pending || saving || blocked} onClick={() => void toggle()} aria-label={locked ? '잔액 잠금 해제' : '잔액 잠금'}><Icon name={locked ? 'lock' : 'unlock'} size={17} /></button>
  </div>
  <p className="helper">{future ? '미래 날짜의 체크카드 계좌 잔액은 조회하거나 입력할 수 없어요.' : pending ? '저장 중…' : locked ? amount === '' ? '잠금을 해제하고 실제 잔액을 입력해 주세요.' : '실제 잔액이 저장되어 잠겨 있어요.' : '입력 후 잠금을 누르면 저장돼요. 계산 잔액에는 반영되지 않아요.'}</p>
  {error && <p role="alert">{error}</p>}
 </>
}
