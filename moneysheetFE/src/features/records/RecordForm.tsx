import FeedbackDialog from '../../components/FeedbackDialog'
import ClearableInput from '../../components/ClearableInput'
import { InlineCreationGroup } from '../../components/InlineCreationGroup'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import AppSelect from '../../components/AppSelect'
import MoneyInput from '../../components/MoneyInput'
import TimePicker from '../../components/TimePicker'
import { useEffect, useRef, useState } from 'react'
import type { ListKind, MoneyRecord, RecordDraft, Direction } from '../../data/models'
import type { BudgetSummary } from '../../data/MoneySheetDataAccess'
import { validateRecord } from '../../data/validation'
import { daysInMonth, localTimeValue } from '../../utils/date'
import { useDataAccess, errorMessage } from '../../data/DataProvider'
import CategoryPicker from '../../components/CategoryPicker'
import PaymentMethodPicker from '../../components/PaymentMethodPicker'
import { won } from '../../utils/money'
import { createWriteAttempt, type CreateOptions } from '../../data/writeAttempt'

export type RecordContinuation = Pick<RecordDraft, 'date' | 'direction' | 'categoryId' | 'paymentMethodId'>

export default function RecordForm({ kind, item, initialDate, budget, refreshing, continuation, onSave, onDelete, onCancel, inPanel = false }: {
  inPanel?: boolean;
  kind: ListKind; item?: Readonly<MoneyRecord>; initialDate: string; budget: BudgetSummary | null; refreshing: boolean;
  continuation?: RecordContinuation;
  onSave: (draft: RecordDraft, options?: CreateOptions, keepWriting?: boolean) => Promise<void>; onDelete: () => Promise<void>; onCancel: () => void;
}) {
  const { pending, notifyRecordSave, notifyRecordDeleted } = useDataAccess()
  const [date, setDate] = useState(item?.date ?? continuation?.date ?? initialDate)
  const [time, setTime] = useState(() => item?.time ?? localTimeValue(new Date()))
  const [direction, setDirection] = useState<Direction>(item?.direction ?? continuation?.direction ?? 'expense')
  const [categoryId, setCategoryId] = useState<string | null>(item?.categoryId ?? continuation?.categoryId ?? null)
  const [paymentMethodId, setPaymentMethodId] = useState<string | null>(item?.paymentMethodId ?? continuation?.paymentMethodId ?? null)
  const [amount, setAmount] = useState(item ? won(Math.abs(item.amount)) : '')
  const [title, setTitle] = useState(item?.title ?? '')
  const [budgetItemId, setBudgetItemId] = useState(item?.budgetItemId ?? '')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [error, setError] = useState('')
  const [attempt] = useState(createWriteAttempt)
  const working = useRef(false), composing = useRef(false), active = useRef(true)
  const contentInput = useRef<HTMLInputElement>(null)
  const [submitting, setSubmitting] = useState(false)
  const originalTime = useRef(time)
  const blocked = pending || refreshing || submitting
  useEffect(() => { active.current = true; return () => { active.current = false } }, [])
  useEffect(() => { if (continuation && !blocked) contentInput.current?.focus() }, [continuation, blocked])
  const isMemo = kind === 'memos'
  const isFixed = kind === 'fixed-pay'
  const paymentMethodRequired = !isMemo
  const methodDirection = kind === 'income' ? 'income' : isFixed || kind === 'extra' ? 'expense' : direction
  const amountLabel = isFixed ? '이번 지급액' : isMemo ? direction === 'income' ? '임시 입금 금액' : '임시 출금 금액' : kind === 'transactions' ? direction === 'income' ? '입금 금액' : '지출 금액' : '금액'
  const budgetItems = budget?.items ?? []
  const selectableBudgets = item
    ? budgetItems
    : budgetItems.filter(value => !value.complete && value.remaining > 0)
  const allBudgetsComplete = isFixed && !item && budgetItems.length > 0 && selectableBudgets.length === 0
  const selectedBudget = budgetItems.find(value => value.id === budgetItemId)
  const ownPayment = selectedBudget && item?.budgetItemId === selectedBudget.id ? item.amount : 0
  const availablePayment = selectedBudget ? Math.max(0, selectedBudget.amount - selectedBudget.paid + ownPayment) : 0
  const managementMonth = initialDate.slice(0, 7)
  useUnsavedChanges(time !== originalTime.current || date !== (item?.date ?? continuation?.date ?? initialDate) || direction !== (item?.direction ?? continuation?.direction ?? 'expense') || amount !== (item ? won(Math.abs(item.amount)) : '') || title !== (item?.title ?? '') || categoryId !== (item?.categoryId ?? continuation?.categoryId ?? null) || (paymentMethodId !== (item?.paymentMethodId ?? continuation?.paymentMethodId ?? null)) || budgetItemId !== (item?.budgetItemId ?? ''))
  const submit = async (keepWriting = false) => {
    if (blocked || working.current) return
    if (isFixed && !selectedBudget) {
      setError('고정지출 예산 항목을 선택해 주세요.')
      return
    }
    if (paymentMethodRequired && !paymentMethodId) {
      setError(methodDirection === 'income' ? '입금 방법을 선택해 주세요.' : '결제수단을 선택해 주세요.')
      return
    }
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(amount.trim())) { setError('금액은 1원 이상의 원 단위 정수로 입력해 주세요.'); return }
    const value = Number(amount.replace(/,/g, ''))
    const draft: RecordDraft = {
      date, time, direction: kind === 'transactions' || isMemo ? direction : kind === 'income' ? 'income' : 'expense', title: isFixed ? selectedBudget?.name ?? '' : title.trim(),
      amount: value,
      categoryId: kind === 'transactions' ? categoryId : null,
      budgetItemId: isFixed ? budgetItemId : undefined,
      paymentMethodId,
      completedOn: isMemo ? item?.completedOn ?? null : null,
    }
    const validationError = validateRecord(kind, draft, managementMonth)
    if (validationError) { setError(validationError); return }
    if (isFixed && selectedBudget) {
      if (value > availablePayment) {
        setError(`지급 가능한 금액은 ${won(availablePayment)}원이에요. 초과 지급하려면 예산을 먼저 수정해 주세요.`)
        return
      }
    }
    working.current = true; setSubmitting(true); setError('')
    try {
      if (keepWriting && kind === 'transactions') await onSave(draft, item ? undefined : { idempotencyKey: attempt.keyFor({ kind, managementMonth, draft }) }, true)
      else if (item) await onSave(draft)
      else await onSave(draft, { idempotencyKey: attempt.keyFor({ kind, managementMonth, draft }) })
      attempt.reset()
      notifyRecordSave(true)
    } catch (error) { notifyRecordSave(false); if (active.current) setError(errorMessage(error)) }
    finally { working.current = false; if (active.current) setSubmitting(false) }
  }
  const remove = async () => {
    if (blocked || working.current) return
    working.current = true; setSubmitting(true)
    try { await onDelete(); if(kind === 'transactions' || isMemo)notifyRecordDeleted() } catch (error) { if (active.current) setError(errorMessage(error)); throw error }
    finally { working.current = false; if (active.current) setSubmitting(false) }
  }
  const quickEntry = inPanel && !isFixed
  const amountField = <label className="field"><span>{amountLabel}</span><div className="money-input"><MoneyInput autoFocus={quickEntry && !continuation} aria-label={amountLabel} value={amount} onValueChange={setAmount} required /></div></label>
  const titleField = <label className="field"><span>내용</span><ClearableInput ref={contentInput} type="text" lang="ko" inputMode="text" value={title} onChange={event => setTitle(event.target.value)} required onClear={()=>setTitle('')}/></label>
  return <InlineCreationGroup><form autoComplete="off" className="record-form" onSubmit={event => { event.preventDefault(); if(composing.current&&!(event.nativeEvent as SubmitEvent).submitter)return; void submit() }} noValidate
    onCompositionStartCapture={() => { composing.current = true }} onCompositionEndCapture={() => { composing.current = false }}
    onKeyDownCapture={event => {
      if ((event.key === 'Enter' || event.code === 'Enter') && (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)) {
        event.preventDefault(); event.stopPropagation()
      }
    }}>
    <fieldset className="form-fields" disabled={blocked}>
    {(kind === 'transactions' || isMemo) && <div className="segment wide direction-segment" data-selected={direction} role="group" aria-label={isMemo ? '메모 입출금 구분' : '거래 구분'}>
      <button type="button" data-direction="expense" className={direction === 'expense' ? 'active' : ''} aria-pressed={direction === 'expense'} onClick={() => { setDirection('expense'); if (direction !== 'expense') { setCategoryId(null); setPaymentMethodId(null) } }}>{isMemo ? '임시 출금' : '지출'}</button>
      <button type="button" data-direction="income" className={direction === 'income' ? 'active' : ''} aria-pressed={direction === 'income'} onClick={() => { setDirection('income'); if (direction !== 'income') { setCategoryId(null); setPaymentMethodId(null) } }}>{isMemo ? '임시 입금' : '입금'}</button>
    </div>}
    {quickEntry && <>{amountField}{titleField}</>}
    <div className="record-date-time">
      <label className="field"><span>날짜</span><input autoComplete="off" type="date" value={date} min={managementMonth + '-01'} max={managementMonth + '-' + daysInMonth(managementMonth)} onChange={event => setDate(event.target.value)} required /></label>
      <div className="field"><span>시간</span><TimePicker value={time} onChange={setTime} disabled={blocked} /></div>
    </div>
    {isFixed && <>
      <div className="record-selection-row"><label className="field"><span>고정지출 예산 항목</span><AppSelect aria-label="고정지출 예산 항목" value={budgetItemId} onValueChange={setBudgetItemId}><option value="">항목 선택</option>{selectableBudgets.map(value => <option key={value.id} value={value.id}>{value.name}</option>)}</AppSelect></label><PaymentMethodPicker key={`method:${methodDirection}`} direction={methodDirection} value={paymentMethodId} onChange={setPaymentMethodId} legacyUnset={!!item && item.paymentMethodId == null} /></div>
      {allBudgetsComplete && <p className="form-help">이번 달 고정지출 항목이 모두 지급 완료되었어요.</p>}
      {selectedBudget && <div className="read-only-pair"><span>항목 예산<b>{won(selectedBudget.amount)}원</b></span><span>월 누적 지급<b>{won(selectedBudget.paid)}원</b></span></div>}
    </>}
    {kind === 'transactions' && <div className="record-selection-row"><CategoryPicker key={direction} value={categoryId} onChange={setCategoryId} scope="mainTransaction" direction={direction} /><PaymentMethodPicker key={`method:${methodDirection}`} direction={methodDirection} value={paymentMethodId} onChange={setPaymentMethodId} optional={isMemo} legacyUnset={!!item && item.paymentMethodId == null} /></div>}

    {(kind === 'income' || kind === 'extra') && <PaymentMethodPicker key={`method:${methodDirection}`} direction={methodDirection} value={paymentMethodId} onChange={setPaymentMethodId} legacyUnset={!!item && item.paymentMethodId == null} />}
    {isMemo && <PaymentMethodPicker key={`method:${methodDirection}`} direction={methodDirection} value={paymentMethodId} onChange={setPaymentMethodId} optional legacyUnset={!!item && item.paymentMethodId == null} />}
    {!quickEntry && amountField}
    {isFixed && <button type="button" className="secondary-button" disabled={blocked || !selectedBudget || availablePayment <= 0} onClick={() => {
      if (blocked || !selectedBudget || availablePayment <= 0) return
      setAmount(won(availablePayment)); setError('')
    }}>잔액 모두 입력</button>}
    {!quickEntry && !isFixed && titleField}
    {isMemo && <p className="form-help">완료·취소는 메모 목록의 체크박스에서 처리해 주세요.{item?.completedOn ? ` 완료일: ${item.completedOn}` : ''}</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
    {!isFixed && <p className="form-help">{isMemo ? '메모는 Main 잔액에만 반영돼요. 완료한 날짜의 완료 목록에 저장됩니다.' : kind === 'transactions' ? '카테고리는 비워둘 수 있어요. 저장한 기록은 다시 접속해도 확인할 수 있어요.' : '월별 수입·그 외 지출 기록입니다.'}</p>}
    <div className="form-actions"><button type="button" className="secondary-button" data-discard-input onClick={onCancel}>취소</button><button type="submit" className="primary-button record-save">저장</button></div>
    {kind === 'transactions' && <button type="button" className="secondary-button record-save" onClick={() => void submit(true)}>저장 및 계속 이어쓰기</button>}
    {item && <button type="button" className="delete-button" onClick={() => { if(kind === 'transactions' || isMemo)setDeleteOpen(true); else void remove().catch(()=>{}) }}>삭제</button>}
    </fieldset>
  </form>
  <FeedbackDialog open={deleteOpen} mode="confirm" title="정말로 삭제하시겠습니까?" description="" danger cancelLabel="취소" confirmLabel="삭제" confirmDisabled={blocked} onClose={()=>setDeleteOpen(false)} onConfirm={remove}/>
  </InlineCreationGroup>
}
