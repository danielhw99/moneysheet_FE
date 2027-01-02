import {useSlideMotion} from '../../navigation/useSlideMotion'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useEffect, useState } from 'react'
import type { Screen, RecordEntry } from '../../types/navigation'
import type { ListKind, MoneyRecord } from '../../data/models'
import { useDataAccess, errorMessage } from '../../data/DataProvider'
import { useDataQuery } from '../../data/useDataQuery'
import { recordValue } from '../../data/values'
import Icon from '../../components/Icon'
import Header from '../../components/Header'
import QueryStatus from '../../components/QueryStatus'
import { localDateValue } from '../../utils/date'
import { won, signedWon } from '../../utils/money'
import RecordForm, { type RecordContinuation } from './RecordForm'
import { useRecordPages } from './useRecordPages'
import type { RecordQuery } from '../../data/MoneySheetDataAccess'

const listConfig: Record<ListKind, { title: string; add: string }> = {
  transactions: { title: '내역', add: '거래 추가' }, memos: { title: '메모', add: '메모 추가' },
  'fixed-pay': { title: '고정지출 지급', add: '지급 기록 추가' }, income: { title: '수입', add: '수입 추가' }, extra: { title: '그 외 지출', add: '지출 추가' },
}

export default function RecordList({ kind, go, date, changeDate, initialEntry, onCloseEntry, inPanel = false }: {
  inPanel?: boolean;
  initialEntry?: RecordEntry; onCloseEntry?: () => void;
  kind: ListKind; go: (s: Screen) => void; date: string; changeDate: (date: string) => void;
}) {
  const { pending, mutate, notifyRecordSave } = useDataAccess()
  const [listEditing, setEditing] = useState<Readonly<MoneyRecord> | 'new' | null>(null)
  const [continuation, setContinuation] = useState<{ seed: RecordContinuation; version: number } | null>(null)
  const entry = initialEntry && continuation ? 'new' : initialEntry
  const [memoTab, setMemoTab] = useState<'pending' | 'completed'>('pending')
  const [actionError, setActionError] = useState('')
  useEffect(() => { setActionError(''); setEditing(null); setContinuation(null) }, [kind, date])
  const cfg = listConfig[kind]
  const monthly = kind === 'income' || kind === 'extra'
  const month = date.slice(0, 7)
  const recordQuery:RecordQuery=kind==='memos'?{kind,date,memoStatus:memoTab}:monthly?{kind,month}:{kind,date}
  const query = useDataQuery(`records:${kind}:${date}:${memoTab}:${entry === 'new' ? 'new' : entry?.id ?? 'list'}`, async api => {
    const [list,budget,categories,paymentMethods,entryRecord]=await Promise.all([
      entry ? Promise.resolve(null) : api.getRecords(recordQuery),
      kind==='fixed-pay'?api.getBudget(month):Promise.resolve(null),
      // The side pane uses the form's own pickers and never renders list labels.
      !inPanel && kind==='transactions'?api.getCategories({scope:'mainTransaction'}):Promise.resolve([]),
      inPanel ? Promise.resolve([]) : monthly ? api.getPaymentMethods(kind === 'income' ? 'income' : 'expense') : kind === 'fixed-pay' ? api.getPaymentMethods('expense') : Promise.all([api.getPaymentMethods('expense'), api.getPaymentMethods('income')]).then(lists => lists.flat()),
      entry && entry !== 'new' ? api.getRecord(kind, month, entry.id) : Promise.resolve(null),
    ])
    return {list,budget,categories,paymentMethods,entryRecord}
  })
  const data=query.data
  const editing = continuation !== null || entry === 'new' ? 'new' : entry ? data?.entryRecord ?? null : listEditing
  const showingEditor = !!initialEntry || !!editing
  const transitionRef=useSlideMotion<HTMLElement>(showingEditor?'editor':'list',()=>showingEditor?'forward':'back')
  const recordTone = kind === 'fixed-pay' ? 'fixed' : kind === 'transactions' || kind === 'memos' ? kind : undefined
  const finish = () => { if (initialEntry) { if (onCloseEntry) onCloseEntry(); else go('daily') } else { setEditing(null); setContinuation(null) } }
  const pages=useRecordPages(recordQuery,data?.list ?? undefined,pending || query.loading || !!query.error)
  const rows=pages.rows
  const moveDate = (offset: number) => {
    const [year, month, day] = date.split('-').map(Number)
    changeDate(localDateValue(new Date(year, month - 1 + (monthly ? offset : 0), monthly ? 1 : day + offset)))
  }
  const toggleMemo = async (item: Readonly<MoneyRecord>) => {
    setActionError('')
    try { await mutate(api => item.completedOn === date ? api.cancelMemoCompletion(month, item.id) : api.completeMemo(month, item.id, date)); notifyRecordSave(true) }
    catch (error) { notifyRecordSave(false); setActionError(errorMessage(error)) }
  }
  const Container = inPanel ? 'section' : 'main'
  return <Container ref={transitionRef} className={`detail-shell records-detail ${showingEditor ? 'is-editing' : ''}`} data-record-tone={recordTone}>
    <Header title={showingEditor ? `${cfg.title} ${initialEntry === 'new' || editing === 'new' ? '추가' : '편집'}` : cfg.title} onBack={() => { if (!pending) showingEditor ? finish() : go(monthly ? 'monthly' : 'daily') }} />
    {showingEditor && <QueryStatus {...query} quietLoading={!!query.data} />}
    {actionError && <p className="query-status" role="alert">{actionError}</p>}
    {editing && data ? <RecordForm inPanel={inPanel} key={continuation?.version ?? 0} kind={kind} item={editing === 'new' ? undefined : editing} initialDate={date} budget={data.budget} refreshing={query.loading || !!query.error} continuation={continuation?.seed}
      onSave={async (input, options, keepWriting) => {
        await mutate(api => editing === 'new' ? api.createRecord({ kind, managementMonth: month, input }, options) : api.updateRecord(editing.id, { kind, managementMonth: month, input }))
        if (keepWriting && kind === 'transactions') {
          setContinuation(previous => ({ seed: { date: input.date, direction: input.direction, categoryId: input.categoryId, paymentMethodId: input.paymentMethodId ?? null }, version: (previous?.version ?? 0) + 1 }))
          setEditing('new')
        } else finish()
      }}
      onDelete={async () => { if (editing !== 'new') await mutate(api => api.deleteRecord(kind, month, editing.id)); finish() }} onCancel={finish} /> : initialEntry ? null : <>
      <div className="date-strip">
        <button type="button" disabled={pending} aria-label={monthly ? '이전 달' : '이전 날짜'} onClick={() => moveDate(-1)}><Icon name="back" size={17} /></button>
        <strong>{new Date(date + 'T12:00:00').toLocaleDateString('ko-KR', monthly ? { year: 'numeric', month: 'long' } : { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long' })}</strong>
        <button type="button" disabled={pending} className="flip" aria-label={monthly ? '다음 달' : '다음 날짜'} onClick={() => moveDate(1)}><Icon name="back" size={17} /></button>
      </div>
      {kind === 'memos' && <div className="segment" role="group" aria-label="메모 상태">
        <button type="button" disabled={pending} className={memoTab === 'pending' ? 'active' : ''} aria-pressed={memoTab === 'pending'} onClick={() => setMemoTab('pending')}>미완료</button>
        <button type="button" disabled={pending} className={memoTab === 'completed' ? 'active' : ''} aria-pressed={memoTab === 'completed'} onClick={() => setMemoTab('completed')}>완료 이력</button>
      </div>}
      <div className="records-scroll" role="region" aria-label="기록 목록"><div className="record-list" aria-busy={query.loading}>
        <QueryStatus {...query} />
        {data && !query.loading && !query.error && rows.length === 0 && <p className="record-empty">{kind === 'memos' ? memoTab === 'completed' ? '이 날짜에 완료한 메모가 없습니다.' : '미완료 메모가 없습니다.' : '해당 기간의 기록이 없습니다.'}</p>}
        {rows.map(item => {
          const category = data?.categories.find(category => category.id === item.categoryId)
          const budgetItem = data?.budget?.items.find(value => value.id === item.budgetItemId)
          const paymentMethod = item.paymentMethodId ? data?.paymentMethods.find(method => method.id === item.paymentMethodId) : null
          const paymentLabel = paymentMethod?.name ?? '미지정'
          const detail = kind === 'memos' ? `${item.completedOn === date ? '완료일 ' + item.completedOn : '작성일 ' + item.date} · ${paymentLabel}`
            : kind === 'fixed-pay' ? `${budgetItem ? budgetItem.complete ? '월 기준 지급 완료' : `월 기준 잔여 ${won(budgetItem.remaining)}원` : '예산 항목 없음'} · ${paymentLabel}`
            : kind === 'transactions' ? `${category?.name ?? '미분류'} · ${paymentLabel}` : `${item.date} · ${paymentLabel}`
          return <div className={`record-row ${kind === 'memos' ? `memo-record-row ${item.completedOn === date ? 'memo-completed' : ''}` : ''}`} key={item.id}>
            {kind === 'memos' ? <label className="memo-record-check"><input type="checkbox" disabled={pending || query.loading || !!query.error} checked={item.completedOn === date} onChange={() => void toggleMemo(item)} aria-label={item.title + (item.completedOn === date ? ' 완료 취소' : ' 완료')} /></label>
              : <span className="record-date">{monthly ? Number(item.date.slice(8)) + '일' : item.time}</span>}
            <button type="button" className="memo-record-open" disabled={pending || query.loading || !!query.error} onClick={() => setEditing(item)}>
              <span className="record-title">{kind === 'memos' && <span className="memo-badges"><small className={item.direction === 'income' ? 'amount-income' : 'amount-expense'}>{item.direction === 'income' ? '임시 입금' : '임시 출금'}</small><small>{item.completedOn === date ? '완료' : '미완료'}</small></span>}<b>{kind === 'fixed-pay' ? budgetItem?.name ?? item.title : item.title}</b><small>{detail}</small></span>
              <strong className={kind === 'income' || (kind === 'transactions' || kind === 'memos') && item.direction === 'income' ? 'amount-income' : 'amount-expense'}>{kind === 'transactions' || kind === 'memos' ? signedWon(recordValue(item)) : won(item.amount) + '원'}</strong><Icon name="chevron" size={16} />
            </button>
          </div>
        })}
      </div>
      {pages.error && <div className="query-status" role="alert">{pages.error}<button type="button" disabled={pages.loading || pending} onClick={() => void pages.loadMore()}>더 보기 다시 시도</button><button type="button" disabled={pending} onClick={query.retry}>목록 처음부터</button></div>}
      {pages.nextCursor && <button type="button" className="secondary-button load-more" disabled={pending || query.loading || pages.loading || !!query.error} onClick={() => void pages.loadMore()}>{pages.loading && <LoadingSpinner/>}{pages.loading?'불러오는 중…':'더 보기'}</button>}
      </div>
      {data?.list && (kind === 'transactions' ? <dl className="transaction-totals" aria-label="지출 및 입금 합계">
        <div><dt>지출 합계</dt><dd className="amount-expense">{won(data.list.expenseTotal)}원</dd></div>
        <div><dt>입금 합계</dt><dd className="amount-income">{won(data.list.incomeTotal)}원</dd></div>
      </dl> : <div className="list-total"><span>{kind === 'memos' ? '미완료 보정' : kind === 'fixed-pay' ? '지급 합계' : '월 합계'}</span><strong className={kind === 'memos' ? undefined : kind === 'income' ? 'amount-income' : 'amount-expense'}>{kind === 'memos' ? signedWon(data.list.pendingMemoTotal) : won(kind === 'extra' ? data.list.expenseTotal : data.list.total) + '원'}</strong></div>)}
      <button type="button" className="primary-button bottom-action record-add" disabled={pending || query.loading || !!query.error || !data} onClick={() => setEditing('new')}><Icon name="plus" size={18} />{cfg.add}</button>
    </>}
  </Container>
}
