import {useSlideMotion} from '../../navigation/useSlideMotion'
import LivingBudgetPaymentHelp from './LivingBudgetPaymentHelp'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import { useOnboarding } from '../onboarding/OnboardingProvider'
import { budgetAmount } from './budgetInput'
import BudgetSetupScreen from './BudgetSetupScreen'
import MoneyInput from '../../components/MoneyInput'
import { useEffect, useState } from 'react'
import type { LivingBudget } from '../../data/models'
import type { Screen } from '../../types/navigation'
import type { BudgetItemSummary } from '../../data/MoneySheetDataAccess'
import { useDataAccess, errorMessage } from '../../data/DataProvider'
import { useDataQuery } from '../../data/useDataQuery'
import Icon from '../../components/Icon'
import Header from '../../components/Header'
import QueryStatus from '../../components/QueryStatus'
import FixedBudgetForm from './FixedBudgetForm'
import { currentMonth } from '../../utils/date'
import { won } from '../../utils/money'

export default function BasicBudget({ go, month, locked, setLocked, onCancelSetup, section = 'basic' }: {
  go: (s: Screen) => void
  month: string
  locked: boolean
  setLocked: (locked: boolean) => void
  onCancelSetup?: () => void
  section?: 'basic' | 'basic-fixed' | 'basic-living'
}) {
  const { pending, mutate } = useDataAccess()
  const guide = useOnboarding()
  const query = useDataQuery(`budget:${month}`, api => api.getBudget(month))
  const [setup, setSetup] = useState(false)
  useEffect(() => {
    if (query.errorCode === 'BUDGET_NOT_READY' && month === currentMonth()) setSetup(true)
  }, [query.errorCode, month])
  const budget = query.data
  const [livingBudgetDraft, setLivingBudgetDraft] = useState<Record<'weekday'|'saturday'|'sunday', string> | null>(null)
  const [saveError, setSaveError] = useState('')
  const hasUnsavedLivingBudget = livingBudgetDraft !== null && (['weekday', 'saturday', 'sunday'] as const).some(key => livingBudgetDraft[key].replace(/,/g, '') !== String(budget?.livingBudget[key] ?? ''))
  useUnsavedChanges(hasUnsavedLivingBudget)
  const saveLivingBudget = async () => {
    if (!budget || locked || pending || query.loading || query.error) return
    if (month !== currentMonth()) { setSaveError('지난달 생활 예산은 수정할 수 없어요.'); return }
    setSaveError('')
    const values = livingBudgetDraft ?? { weekday: budget.livingBudget.weekday===null?'':won(budget.livingBudget.weekday), saturday: budget.livingBudget.saturday===null?'':won(budget.livingBudget.saturday), sunday: budget.livingBudget.sunday===null?'':won(budget.livingBudget.sunday) }
    let input: LivingBudget
    try { input = { paymentMode:budget.livingBudget.paymentMode,weekday: budgetAmount(values.weekday), saturday: budgetAmount(values.saturday), sunday: budgetAmount(values.sunday) } }
    catch (error) { setSaveError(errorMessage(error)); return }
    try {
      await mutate(api => api.updateLivingBudget(month, input))
      setLivingBudgetDraft(null)
      setLocked(true)
    } catch (error) { setSaveError(errorMessage(error)) }
  }
  const [editing, setEditing] = useState<BudgetItemSummary | 'new' | null>(null)
  const transitionRef=useSlideMotion<HTMLElement>(editing?'editor':'list',()=>editing?'forward':'back')
  const [, refreshMonth] = useState(currentMonth)
  const pastMonth = month < currentMonth()
  const futureMonth = month > currentMonth()
  const readOnly = locked || pastMonth || futureMonth || pending || query.loading || !!query.error
  const openForm = (item: BudgetItemSummary | 'new') => {
    const nowMonth = currentMonth()
    if (month < nowMonth) { refreshMonth(nowMonth); return }
    if (!readOnly) setEditing(item)
  }
  if (setup) return <BudgetSetupScreen month={month} onDone={(saved) => { if(saved)guide?.finishSetup(); setSetup(false); query.retry() }} onCancel={onCancelSetup ?? (() => go('monthly'))} />
  if (!budget && query.errorCode === 'BUDGET_NOT_READY') return <main className="detail-shell"><Header title="기본지출" onBack={() => go('monthly')} /><p className="notice">{month === currentMonth() ? '예산 설정을 준비하고 있어요…' : '이 월에는 완료된 예산이 없어요. 현재 월에서 예산을 설정해 주세요.'}</p></main>
  if (!budget) return <main className="detail-shell"><Header title="기본지출" onBack={() => go('monthly')} /><QueryStatus {...query} /></main>
  const fixed = section === 'basic-fixed'
  const unavailable = query.loading || !!query.error
  if (section === 'basic') return (
    <main className="detail-shell budget-detail">
      <Header title="기본지출" onBack={() => go('monthly')} />
      <QueryStatus {...query} quietLoading />
      <div className="sub-month">{month.replace('-', '.')} {(pastMonth || futureMonth) && <span>조회 전용</span>}</div>
      <div className="monthly-list budget-menu">
        <button className="monthly-card" disabled={pending || unavailable} onClick={() => go('basic-fixed')}>
          <span className="section-icon"><Icon name="wallet" size={19}/></span>
          <span className="monthly-copy"><b>고정지출</b><small>등록 항목 {budget.items.length}개</small></span>
          <strong>{unavailable ? '—' : won(budget.fixedTotal) + '원'}</strong><Icon name="chevron" size={17}/>
        </button>
        <button className="monthly-card" disabled={pending || unavailable} onClick={() => go('basic-living')}>
          <span className="section-icon extra"><Icon name="calendar" size={19}/></span>
          <span className="monthly-copy"><b>생활 예산</b><small>요일별 하루 예산</small></span>
          <strong>{unavailable ? '—' : won(budget.livingBudgetSummary.total) + '원'}</strong><Icon name="chevron" size={17}/>
        </button>
      </div>
    </main>
  )
  if (editing) return <FixedBudgetForm motionRef={transitionRef} item={editing === 'new' ? undefined : editing} refreshing={query.loading} loadError={query.error} retry={query.retry}
    onCancel={() => setEditing(null)} onDelete={async () => {
      if (locked || month !== currentMonth()) throw new Error('예산 잠금·지난달 여부를 확인해 주세요.')
      if (editing !== 'new') await mutate(api => api.deleteBudgetItem(month, editing.id))
      setEditing(null)
    }} onSave={async (input, options) => {
      if (locked || month !== currentMonth()) throw new Error('예산 잠금·지난달 여부를 확인해 주세요.')
      await mutate(api => editing === 'new' ? api.createBudgetItem(month, input, options) : api.updateBudgetItem(month, editing.id, input))
      setEditing(null)
    }} />
  return (
    <main ref={transitionRef} className="detail-shell budget-detail">
      <Header title={fixed ? '고정지출' : '생활 예산'} onBack={() => go('basic')} />
      <QueryStatus {...query} quietLoading />
      <div className="sub-month">{month.replace('-', '.')} {pastMonth || futureMonth ? <span>{pastMonth?'지난달 · 조회 전용':'미래 월 · 조회 전용'}</span> : <button className={`lock-button budget-lock-toggle ${locked ? 'locked' : ''}`} disabled={pending || unavailable} aria-pressed={locked} aria-label={locked ? '예산 잠금 해제' : '예산 잠금'} onClick={() => { setSaveError(''); setLocked(!locked) }}><Icon name={locked ? 'lock' : 'unlock'} size={17} /><span>{locked?'예산 잠금':'편집 중'}</span></button>}</div>
      <p className="notice">{pastMonth ? '지난달 예산은 수정할 수 없어요.' : futureMonth ? '미래 월 예산은 조회만 할 수 있어요.' : locked ? hasUnsavedLivingBudget && !query.loading ? '미저장 생활 예산 변경이 있어요. 잠금을 해제하고 저장해 주세요.' : '잠금을 해제하면 이번 달 예산을 수정할 수 있어요.' : `수정한 값은 ${Number(month.slice(5))}월 전체에 적용됩니다.`}</p>
      {saveError && <p className="query-status" role="alert">{saveError}</p>}
      <div className="budget-columns">
        {fixed ? <section className="budget-column">
          <div className="column-head fixed-budget-head">
            <span>월 합계 <strong>{won(budget.fixedTotal)}원</strong></span>
            <span>고정비 잔액 <strong data-testid="monthly-fixed-remaining">{unavailable ? '—' : won(budget.items.reduce((sum, item) => sum + item.remaining, 0)) + '원'}</strong></span>
          </div>
          <div className="column-scroll">
            {budget.items.length === 0 && <p className="budget-empty">등록한 고정비가 없어요.</p>}
            {budget.items.map(item => {
              const state = item.complete ? '완료' : `잔여 ${won(item.remaining)}원`
              return <button className="budget-row" key={item.id} disabled={readOnly} onClick={() => openForm(item)}><span><b className="truncate">{item.name}</b><small className={state === '완료' ? 'complete' : ''}>{state}</small></span><strong>{won(item.amount)}원</strong></button>
            })}
          </div>
        </section> : <section className="budget-column living-budget-column">
          <div className="column-head"><span>월 합계 <strong>{won(budget.livingBudgetSummary.total)}원</strong></span></div>
          <div className="column-scroll">
            {([['주중', 'weekday'], ['토요일', 'saturday'], ['일요일', 'sunday']] as const).map(([label, key]) => <label className="budget-input" key={key}><span>{label}</span><div><MoneyInput disabled={readOnly} value={livingBudgetDraft?.[key] ?? (budget.livingBudget[key]===null?'':won(budget.livingBudget[key]))} onValueChange={value => setLivingBudgetDraft(previous => ({ ...(previous ?? { weekday: budget.livingBudget.weekday===null?'':won(budget.livingBudget.weekday), saturday: budget.livingBudget.saturday===null?'':won(budget.livingBudget.saturday), sunday: budget.livingBudget.sunday===null?'':won(budget.livingBudget.sunday) }), [key]: value }))} /></div></label>)}
            <div className="form-help living-budget-payment-notice"><span>{budget.livingBudget.paymentMode==='monthStart'?'생활 예산은 월초에 한 달 전액이 반영됩니다.':'생활 예산은 1, 2, 3차로 나누어 계산됩니다.'}</span><LivingBudgetPaymentHelp mode={budget.livingBudget.paymentMode}/></div>
            <div className="periods">
              <span><small>1차</small><b>{budget.livingBudget.paymentMode==='monthStart'?'월 전체':'1~10일'}</b><strong>{won(budget.livingBudgetSummary.installments[0])}원</strong></span>
              {budget.livingBudget.paymentMode!=='monthStart' && <><span><small>2차</small><b>11~20일</b><strong>{won(budget.livingBudgetSummary.installments[1])}원</strong></span>
              <span><small>3차</small><b>21일~말일</b><strong>{won(budget.livingBudgetSummary.installments[2])}원</strong></span></>}
            </div>
          </div>
        </section>}
      </div>
      {fixed ? <button className="primary-button bottom-action" disabled={pastMonth || futureMonth || pending || unavailable}
        onClick={() => { if (locked) setLocked(false); setEditing('new') }}>
        {locked ? '잠금 해제하고 고정비 추가' : '고정비 추가'}
      </button> : <button className="primary-button bottom-action" disabled={readOnly} onClick={() => void saveLivingBudget()}>저장</button>}
    </main>
  )
}
