import ClearableInput from './ClearableInput'
import { useInlineCreation } from './InlineCreationGroup'
import { useId, useState } from 'react'
import { useUnsavedChanges } from '../navigation/BackNavigation'
import AppSelect from './AppSelect'
import LoadingSpinner from './LoadingSpinner'
import QueryStatus from './QueryStatus'
import type { PaymentMethod } from '../data/models'
import { errorMessage, useDataAccess } from '../data/DataProvider'
import { useDataQuery } from '../data/useDataQuery'

export default function PaymentMethodPicker({
  direction = 'expense',
  value,
  onChange,
  optional = false,
  legacyUnset = false,
}: {
  direction?: 'income' | 'expense'
  value: string | null
  onChange: (id: string | null) => void
  optional?: boolean
  legacyUnset?: boolean
}) {
  const { pending, mutate } = useDataAccess()
  const query = useDataQuery(`payment-methods:${direction}`, api => api.getPaymentMethods(direction))
  const label = direction === 'income' ? '입금 방법' : '결제수단'
  const statusId = useId()
  const [adding, setAdding] = useInlineCreation()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [created, setCreated] = useState<Readonly<PaymentMethod> | null>(null)
  const choices = query.data ?? []
  const displayed = created && created.direction === direction && !choices.some(item => item.id === created.id) ? [...choices, created] : choices
  useUnsavedChanges(name !== '')

  const cancel = () => {
    setAdding(false)
    setName('')
    setError('')
  }

  const add = async () => {
    if (pending) return
    if (!name.trim()) {
      setError(`${label} 이름을 입력해 주세요.`)
      return
    }
    try {
      const method = await mutate(api => api.createPaymentMethod({ name, direction }))
      setCreated(method)
      onChange(method.id)
      cancel()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="category-picker">
      <label className="field">
        <span>{label}{optional ? ' (선택)' : ''}</span>
        <span className="category-select-field">
          <AppSelect
            aria-label={optional ? `${label} (선택)` : label}
            value={value ?? ''}
            disabled={pending || query.loading || !query.data}
            aria-busy={query.loading}
            aria-describedby={query.error ? statusId : undefined}
            onValueChange={next => {
              if (next === '__add__') {
                setAdding(true)
                return
              }
              onChange(next || null)
              cancel()
            }}
          >
            <option value="">
              {query.loading && !query.data
                ? `${label} 불러오는 중…`
                : optional
                  ? '미선택'
                  : legacyUnset
                    ? `미지정 (${label} 선택)`
                    : `${label} 선택`}
            </option>
            {displayed.map(item => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
            <option value="__add__">＋ {label} 추가</option>
          </AppSelect>
          {query.loading && <LoadingSpinner />}
        </span>
      </label>
      {query.error && (
        <div id={statusId} className="category-picker-status">
          <QueryStatus loading={false} error={query.error} retry={query.retry} />
        </div>
      )}
      {adding && (
        <fieldset className="category-add" disabled={pending}>
          <legend>{label} 추가</legend>
          <label className="field">
            <span>새 {label} 이름</span>
            <ClearableInput
              autoFocus
              value={name}
              onChange={event => setName(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void add()
                }
              }}
             onClear={()=>setName('')}/>
          </label>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button type="button" className="secondary-button" data-discard-input onClick={cancel}>
              추가 취소
            </button>
            <button type="button" className="primary-button" onClick={() => void add()}>
              추가
            </button>
          </div>
        </fieldset>
      )}
    </div>
  )
}
