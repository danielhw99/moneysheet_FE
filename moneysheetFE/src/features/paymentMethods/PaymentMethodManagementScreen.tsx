import ClearableInput from '../../components/ClearableInput'
import { useEffect, useRef, useState } from 'react'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import type { Screen } from '../../types/navigation'
import type { PaymentMethod } from '../../data/models'
import { DataAccessError } from '../../data/MoneySheetDataAccess'
import FeedbackDialog from '../../components/FeedbackDialog'
import { ApiError } from '../../api/httpClient'
import { errorMessage, useDataAccess } from '../../data/DataProvider'
import { useDataQuery } from '../../data/useDataQuery'
import Header from '../../components/Header'
import QueryStatus from '../../components/QueryStatus'

export default function PaymentMethodManagementScreen({ go }: { go: (screen: Screen) => void }) {
  const { pending, mutate } = useDataAccess()
  const [direction, setDirection] = useState<'expense' | 'income'>('expense')
  const label = direction === 'income' ? '입금 방법' : '지출 결제수단'
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Readonly<PaymentMethod> | null>(null)
  const content = useRef<HTMLElement>(null)

  const query = useDataQuery(`payment-methods:${direction}`, api => api.getPaymentMethods(direction))

  useEffect(() => {
    if (editing && !query.loading && !query.error && query.data && !query.data.some(item => item.id === editing)) {
      setEditing(null)
      setName('')
      setError('')
    }
  }, [editing, query.data, query.loading, query.error])

  const blocked = pending || query.loading || !!query.error
  const rows = [...(query.data ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'ko') || a.id.localeCompare(b.id))
  const reset = () => {
    setEditing(null)
    setName('')
    setAdding(false)
    setNewName('')
    setError('')
  }

  const validName = (value: string) => {
    const trimmed = value.trim()
    if (!trimmed || [...trimmed].length > 100 || [...trimmed.toLowerCase()].length > 100) {
      throw new Error('결제수단 이름은 1~100자로 입력해 주세요.')
    }
    return trimmed
  }

  const fail = (failure: unknown) =>
    setError(
      failure instanceof ApiError
        ? failure.fieldErrors.find(item => item.field === 'name')?.message ?? errorMessage(failure)
        : errorMessage(failure),
    )

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (blocked) return
    setError('')
    try {
      if (editing) await mutate(api => api.updatePaymentMethod(editing, { name: validName(name) }))
      else await mutate(api => api.createPaymentMethod({ name: validName(newName), direction }))
      reset()
    } catch (failure) {
      fail(failure)
    }
  }

  const remove = async (item: Readonly<PaymentMethod>) => {
    if (blocked) throw new Error('목록 확인이 끝난 뒤 다시 시도해 주세요.')
    setError('')
    try {
      await mutate(api => api.deletePaymentMethod(item.id))
      if (editing === item.id) { setEditing(null); setName('') }
    } catch (failure) {
      fail(failure)
      if ((failure instanceof ApiError || failure instanceof DataAccessError) && failure.code === 'NOT_FOUND') query.retry()
      throw failure
    }
  }

  useUnsavedChanges(
    (adding && newName !== '') || (editing !== null && name !== (query.data?.find(item => item.id === editing)?.name ?? '')),
  )

  return (
    <main className="detail-shell category-management-screen">
      <Header title="결제수단 관리" onBack={() => { if (!pending) go('home') }} />
      <section className="category-management-content" ref={content} tabIndex={-1} aria-label="결제수단 관리 영역">
        <div className="segment wide" role="group" aria-label="방법 구분">
          <button type="button" className={direction === 'expense' ? 'active' : ''} disabled={pending || adding || !!editing || !!deleteTarget} onClick={() => { reset(); setDirection('expense') }}>지출 결제수단</button>
          <button type="button" className={direction === 'income' ? 'active' : ''} disabled={pending || adding || !!editing || !!deleteTarget} onClick={() => { reset(); setDirection('income') }}>입금 방법</button>
        </div>
        <QueryStatus {...query} quietLoading={!!query.data} />
        {!adding && !editing && (
          <button type="button" className="primary-button" disabled={blocked} onClick={() => { reset(); setAdding(true) }}>
            {label} 추가
          </button>
        )}
        {adding && (
          <form autoComplete="off" onSubmit={save} noValidate>
            <fieldset className="form-fields" disabled={blocked}>
              <label className="field">
                <span>새 {direction === 'income' ? '입금 방법' : '결제수단'} 이름</span>
                <ClearableInput
                  autoFocus
                  value={newName}
                  aria-describedby={error ? 'payment-method-management-error' : undefined}
                  onChange={event => {
                    setNewName(event.target.value)
                    setError('')
                  }}
                 onClear={()=>{
                    setNewName('')
                    setError('')
                  }}/>
              </label>
              <div className="form-actions">
                <button type="button" className="secondary-button" onClick={reset}>
                  취소
                </button>
                <button type="submit" className="primary-button">
                  추가
                </button>
              </div>
            </fieldset>
          </form>
        )}
        {error && (
          <div className="category-action-error">
            <p id="payment-method-management-error" role="alert" className="field-error">
              {error}
            </p>
            <button type="button" className="text-button" disabled={pending} onClick={query.retry}>
              목록 새로고침
            </button>
          </div>
        )}
        {!query.loading && !query.error && rows.length === 0 && (
          <p className="record-empty">등록한 {label}이 없습니다.</p>
        )}
        <ul className="category-management-list">
          {rows.map(item => (
            <li key={item.id}>
              {editing === item.id ? (
                <form autoComplete="off" onSubmit={save} noValidate>
                  <fieldset className="form-fields" disabled={blocked}>
                    <label className="field">
                      <span>{direction === 'income' ? '입금 방법' : '결제수단'} 이름 수정</span>
                      <ClearableInput
                        autoFocus
                        value={name}
                        aria-describedby={error ? 'payment-method-management-error' : undefined}
                        onChange={event => {
                          setName(event.target.value)
                          setError('')
                        }}
                       onClear={()=>{
                          setName('')
                          setError('')
                        }}/>
                    </label>
                    <div className="form-actions">
                      <button type="button" className="secondary-button" onClick={reset}>
                        취소
                      </button>
                      <button type="submit" className="primary-button">
                        저장
                      </button>
                      <button type="button" className="text-button delete-button" aria-label={`${item.name} 삭제`} onClick={() => setDeleteTarget(item)}>삭제</button>
                    </div>
                  </fieldset>
                </form>
              ) : (
                <div className="category-management-row">
                  <span>{item.name}</span>
                  <div>
                    <button
                      type="button"
                      className="text-button"
                      disabled={blocked || adding || editing !== null}
                      aria-label={`${item.name} 수정`}
                      onClick={() => {
                        reset()
                        setEditing(item.id)
                        setName(item.name)
                      }}
                    >
                      수정
                    </button>
                    <button type="button" className="text-button delete-button" disabled={blocked} aria-label={`${item.name} 삭제`} onClick={() => setDeleteTarget(item)}>삭제</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      <FeedbackDialog
        open={deleteTarget !== null} mode="confirm" title={`${label} 삭제`}
        description={deleteTarget ? `‘${deleteTarget.name}’\n해당 방법이 삭제됩니다. 연결된 기록의 방법은 미지정으로 표시되며, 기록과 금액은 유지됩니다.` : ''}
        confirmLabel="삭제" danger confirmDisabled={blocked}
        onConfirm={() => deleteTarget ? remove(deleteTarget) : undefined}
        onClose={() => setDeleteTarget(null)} fallbackFocusRef={content} focusAfterConfirm="fallback"
      />
    </main>
  )
}
