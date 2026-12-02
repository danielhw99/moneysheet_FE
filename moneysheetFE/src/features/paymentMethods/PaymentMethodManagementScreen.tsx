import { useEffect, useState } from 'react'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import type { Screen } from '../../types/navigation'
import { ApiError } from '../../api/httpClient'
import { errorMessage, useDataAccess } from '../../data/DataProvider'
import { useDataQuery } from '../../data/useDataQuery'
import Header from '../../components/Header'
import QueryStatus from '../../components/QueryStatus'

export default function PaymentMethodManagementScreen({ go }: { go: (screen: Screen) => void }) {
  const { pending, mutate } = useDataAccess()
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')

  const query = useDataQuery('payment-methods', api => api.getPaymentMethods())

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
      else await mutate(api => api.createPaymentMethod({ name: validName(newName) }))
      reset()
    } catch (failure) {
      fail(failure)
    }
  }

  useUnsavedChanges(
    (adding && newName !== '') || (editing !== null && name !== (query.data?.find(item => item.id === editing)?.name ?? '')),
  )

  return (
    <main className="detail-shell category-management-screen">
      <Header title="결제수단 관리" onBack={() => { if (!pending) go('home') }} />
      <section className="category-management-content" aria-label="결제수단 관리 영역">
        <QueryStatus {...query} quietLoading={!!query.data} />
        {!adding && !editing && (
          <button type="button" className="primary-button" disabled={blocked} onClick={() => { reset(); setAdding(true) }}>
            결제수단 추가
          </button>
        )}
        {adding && (
          <form onSubmit={save} noValidate>
            <fieldset className="form-fields" disabled={blocked}>
              <label className="field">
                <span>새 결제수단 이름</span>
                <input
                  autoFocus
                  value={newName}
                  aria-describedby={error ? 'payment-method-management-error' : undefined}
                  onChange={event => {
                    setNewName(event.target.value)
                    setError('')
                  }}
                />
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
          <p className="record-empty">등록한 결제수단이 없습니다.</p>
        )}
        <ul className="category-management-list">
          {rows.map(item => (
            <li key={item.id}>
              {editing === item.id ? (
                <form onSubmit={save} noValidate>
                  <fieldset className="form-fields" disabled={blocked}>
                    <label className="field">
                      <span>결제수단 이름 수정</span>
                      <input
                        autoFocus
                        value={name}
                        aria-describedby={error ? 'payment-method-management-error' : undefined}
                        onChange={event => {
                          setName(event.target.value)
                          setError('')
                        }}
                      />
                    </label>
                    <div className="form-actions">
                      <button type="button" className="secondary-button" onClick={reset}>
                        취소
                      </button>
                      <button type="submit" className="primary-button">
                        저장
                      </button>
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
                      disabled={blocked}
                      aria-label={`${item.name} 수정`}
                      onClick={() => {
                        reset()
                        setEditing(item.id)
                        setName(item.name)
                      }}
                    >
                      수정
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
