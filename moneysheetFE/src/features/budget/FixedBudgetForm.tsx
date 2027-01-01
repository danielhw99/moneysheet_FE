import ClearableInput from '../../components/ClearableInput'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import { budgetAmount } from './budgetInput'
import MoneyInput from '../../components/MoneyInput'
import { useState, type Ref } from 'react'
import type { BudgetItemInput } from '../../data/models'
import type { BudgetItemSummary } from '../../data/MoneySheetDataAccess'
import { useDataAccess, errorMessage } from '../../data/DataProvider'
import CategoryPicker from '../../components/CategoryPicker'
import Header from '../../components/Header'
import QueryStatus from '../../components/QueryStatus'
import { won } from '../../utils/money'
import { createWriteAttempt, type CreateOptions } from '../../data/writeAttempt'

export default function FixedBudgetForm({ item, refreshing, loadError, retry, onSave, onDelete, onCancel, motionRef }: {
  motionRef?: Ref<HTMLElement>; item?: BudgetItemSummary; refreshing: boolean; loadError: string; retry: () => void; onSave: (input: BudgetItemInput, options?: CreateOptions) => Promise<void>;
  onDelete: () => Promise<void>; onCancel: () => void;
}) {
  const { pending } = useDataAccess()
  const [name, setName] = useState(item?.name ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(item?.categoryId ?? null)
  const [amount, setAmount] = useState(item ? won(item.amount) : '')
  const [error, setError] = useState('')
  const [attempt] = useState(createWriteAttempt)
  useUnsavedChanges(name !== (item?.name ?? '') || categoryId !== (item?.categoryId ?? null) || amount !== (item ? won(item.amount) : ''))
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (pending || refreshing || loadError) return
    if (!name.trim() || !amount.trim()) {
      setError('항목명과 예산 금액을 입력해 주세요.')
      return
    }
    let numericAmount: number
    try { numericAmount = budgetAmount(amount.trim()) } catch (error) { setError(errorMessage(error)); return }
    if ([...name.trim()].length > 100) { setError('항목명은 100자 이내로 입력해 주세요.'); return }
    if (item && numericAmount < item.paid) {
      setError(`이미 지급한 ${won(item.paid)}원보다 작게 예산을 설정할 수 없어요.`)
      return
    }
    const input={ name: name.trim(), categoryId, amount: numericAmount }
    try {
      if (item) await onSave(input)
      else await onSave(input, { idempotencyKey: attempt.keyFor(input) })
      attempt.reset()
    } catch (error) { setError(errorMessage(error)) }
  }
  const remove = async () => {
    if (pending || refreshing || loadError) return
    try { await onDelete() } catch (error) { setError(errorMessage(error)) }
  }
  return (
    <main ref={motionRef} className="detail-shell">
      <Header title={item ? '고정지출 예산 편집' : '고정지출 예산 추가'} onBack={() => { if (!pending) onCancel() }} />
      <QueryStatus loading={refreshing} error={loadError} retry={retry} quietLoading />
      <form autoComplete="off" className="record-form fixed-budget-form" onSubmit={submit} noValidate>
        <fieldset className="form-fields" disabled={pending || refreshing || !!loadError}>
        <label className="field"><span>항목명</span><ClearableInput required value={name} onChange={event => setName(event.target.value)}  onClear={()=>setName('')}/></label>
        <CategoryPicker value={categoryId} onChange={setCategoryId} scope="fixedBudget" />
        <label className="field"><span>예산 금액</span><div className="money-input"><MoneyInput required aria-label="예산 금액" value={amount} onValueChange={setAmount} /></div></label>
        {error && <p className="form-help" role="alert">{error}</p>}
        <div className="form-actions"><button className="secondary-button" type="button" data-discard-input onClick={onCancel}>취소</button><button className="primary-button" type="submit">저장</button></div>
        {item && <button type="button" className="delete-button" onClick={() => void remove()}>삭제</button>}
        </fieldset>
      </form>
    </main>
  )
}
