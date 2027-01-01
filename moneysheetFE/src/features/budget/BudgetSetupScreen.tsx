import ClearableInput from '../../components/ClearableInput'
import { useDataQuery } from '../../data/useDataQuery'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import { useOnboarding } from '../onboarding/OnboardingProvider'
import BudgetStartScreen from '../onboarding/BudgetStartScreen'
import type { DailyLivingBudgetAmounts } from '../onboarding/quickBudgetRecommendation'
import { useEffect, useRef, useState } from 'react'
import QueryStatus from '../../components/QueryStatus'
import Header from '../../components/Header'
import DetailedLivingBudgetFlow from './DetailedLivingBudgetFlow'
import type { LivingBudgetPaymentMode } from '../../data/models'
import MoneyInput from '../../components/MoneyInput'
import CategoryPicker from '../../components/CategoryPicker'
import { errorMessage, useDataAccess } from '../../data/DataProvider'
import type { BudgetPreparation, DraftItem } from '../../data/budgetApi'
import { livingBudgetStartPreview } from './livingBudgetStartPreview'
import { won } from '../../utils/money'
import { validDate,localDateValue } from '../../utils/date'
import { currentMonth } from '../../utils/date'
import { budgetAmount } from './budgetInput'

type Row = { key: number; item: DraftItem; amount: string }
export default function BudgetSetupScreen({ month, onDone, onCancel }: { month: string; onDone: (saved: boolean) => void; onCancel: () => void }) {
  const { mutate, pending } = useDataAccess()
  const guide = useOnboarding()
  const beginSetup = guide?.beginSetup
  const [choosing,setChoosing]=useState(()=>!guide?.welcomeSeen)
  const [draft, setDraft] = useState<BudgetPreparation | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [confirmedItems, setConfirmedItems] = useState<Record<number,string>>({})
  const itemSignature = (item: DraftItem, amount: string) => JSON.stringify([item.name.trim(),item.categoryId,amount.replace(/,/g, "")])
  const [mode,setMode]=useState<LivingBudgetPaymentMode>('threeInstallments')
  const [modeSelected,setModeSelected]=useState(false)
  const [livingBudgetStartDate,setLivingBudgetStartDate]=useState('')
  const [livingBudget, setLivingBudget] = useState({ weekday: '', saturday: '', sunday: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [target, setTarget] = useState('')
  const [step, setStep] = useState<0 | 1>(0)
  const working = useRef(false)
  const content = useRef<HTMLDivElement>(null)
  const choice = useRef<HTMLDivElement>(null)
  const fixedTitle = useRef<HTMLHeadingElement>(null)
  const sequence = useRef(0)
  const readOnly = month !== currentMonth()
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  const request = useRef<{ month: string; attempt: number; promise: Promise<BudgetPreparation> } | null>(null)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    if (readOnly) { setLoading(false); return }
    let active = true
    setLoading(true); setError('')
    // StrictMode reattaches to the same request rather than posting twice.
    if (!request.current || request.current.month !== month || request.current.attempt !== attempt) {
      request.current = { month, attempt, promise: mutate(api => api.prepareBudget(month)) }
    }
    request.current.promise.then(value => {
      if (!active) return
      if (value.status === 'ready') { done.current(false); return }
      beginSetup?.(value.copiedFromMonth !== null)
      setDraft(value)
      setStep(0)
      setMode(value.livingBudget.paymentMode)
      setLivingBudgetStartDate(value.livingBudgetStartDate)
      setRows(value.items.map(item => ({ key: sequence.current++, item, amount: item.amount === null ? '' : String(item.amount) })))
      const initialPreview = livingBudgetStartPreview(month, value.livingBudgetStartDate, { weekday: value.livingBudget.weekday === null ? '' : String(value.livingBudget.weekday), saturday: value.livingBudget.saturday === null ? '' : String(value.livingBudget.saturday), sunday: value.livingBudget.sunday === null ? '' : String(value.livingBudget.sunday) }, value.livingBudget.paymentMode)
      setTarget(initialPreview ? initialPreview.total.toLocaleString('ko-KR') : '')
      setLivingBudget({ weekday: value.livingBudget.weekday === null ? '' : String(value.livingBudget.weekday), saturday: value.livingBudget.saturday === null ? '' : String(value.livingBudget.saturday), sunday: value.livingBudget.sunday === null ? '' : String(value.livingBudget.sunday) })
    }).catch(error => { if (active) setError(errorMessage(error)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [month, readOnly, attempt, mutate, beginSetup])
  const hasChoice=!!draft && guide?.stage==='setup'
  const showChoice=hasChoice && choosing
  useEffect(() => {
    if (!draft) return
    if (showChoice) { choice.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true}); return }
    if (content.current) content.current.scrollTop = 0
    if (step === 0) fixedTitle.current?.focus({ preventScroll: true })
  }, [step, draft, guide?.welcomeSeen, showChoice])
  const fixedItems = () => rows.map(({ item, amount }, index) => {
    if (!item.name.trim() || [...item.name.trim()].length > 100) throw new Error(`고정비 ${index + 1}: 항목명을 1~100자로 입력해 주세요.`)
    try { return { ...item, name: item.name.trim(), amount: budgetAmount(amount) } }
    catch (error) { throw new Error(`고정비 ${index + 1}: ${errorMessage(error)}`) }
  })
  useUnsavedChanges(!!draft && (mode !== draft.livingBudget.paymentMode || livingBudgetStartDate !== draft.livingBudgetStartDate || JSON.stringify(rows.map(row => ({name:row.item.name,categoryId:row.item.categoryId,amount:row.amount.replace(/,/g, '')}))) !== JSON.stringify(draft.items.map(item => ({name:item.name,categoryId:item.categoryId,amount:item.amount === null ? '' : String(item.amount)}))) || (['weekday','saturday','sunday'] as const).some(key => livingBudget[key].replace(/,/g, '') !== (draft.livingBudget[key] === null ? '' : String(draft.livingBudget[key])))))
  const blocked = pending || saving || loading || readOnly
  const advance = () => {
    if (blocked || !draft || working.current) return
    setError('')
    try { fixedItems(); setStep(1) } catch (error) { setError(errorMessage(error)) }
  }
  const previous = () => { if (!blocked && !working.current) { setError(''); setStep(0) } }
  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (blocked || !draft || working.current) return
    if (step === 0) { advance(); return }
    const origin=event.currentTarget.querySelector('.budget-complete-label')?.getBoundingClientRect() ?? null
    setError('')
    try {
      let items: ReturnType<typeof fixedItems>
      try { items = fixedItems() } catch (error) { setStep(0); throw error }
      if(!validDate(livingBudgetStartDate)||livingBudgetStartDate.slice(0,7)!==month||livingBudgetStartDate>localDateValue(new Date())||(!draft.livingBudgetStartDateEditable&&livingBudgetStartDate!==draft.livingBudgetStartDate))throw new Error('생활 예산 시작일을 확인해 주세요.')
      working.current = true; setSaving(true)
      await mutate(api => api.setupBudget(month, { items, livingBudgetStartDate,livingBudget: {paymentMode:mode,weekday:budgetAmount(livingBudget.weekday),saturday:budgetAmount(livingBudget.saturday),sunday:budgetAmount(livingBudget.sunday)} }))
      guide?.finishSetup(true,origin)
      onDone(true)
    } catch (error) { setError(errorMessage(error)) }
    finally { working.current = false; setSaving(false) }
  }
  const confirmItem = (key: number) => {
    if (blocked || working.current) return
    const row = rows.find(value => value.key === key)
    if (!row) return
    setError('')
    try {
      if (!row.item.name.trim() || [...row.item.name.trim()].length > 100) throw new Error('항목명을 1~100자로 입력해 주세요.')
      budgetAmount(row.amount)
      setConfirmedItems(previous => ({...previous,[key]:itemSignature(row.item,row.amount)}))
    } catch (error) { setError(errorMessage(error)) }
  }
  const change = (key: number, patch: Partial<DraftItem>) => { setError(''); setRows(previous => previous.map(row => row.key === key ? { ...row, item: { ...row.item, ...patch } } : row)) }
  const saveQuick = async (livingBudget: DailyLivingBudgetAmounts) => {
    if (blocked || !draft || working.current) throw new Error('잠시 후 다시 시도해 주세요.')
    working.current = true; setSaving(true)
    try {
      await mutate(api => api.setupBudget(month, { items: [], livingBudgetStartDate: month + '-01', livingBudget: { paymentMode: 'monthStart', ...livingBudget } }))
      onDone(true)
    } finally { working.current = false; setSaving(false) }
  }
  const leaveFixed=()=>{
    if(pending || saving || working.current)return
    if(hasChoice){setError('');setChoosing(true)}else onCancel()
  }
  return <>
  {hasChoice && <div ref={choice} hidden={!showChoice} style={{display:showChoice?'contents':'none'}}><BudgetStartScreen disabled={blocked} month={month} onDetailedSetup={()=>{if(blocked)return;guide?.startSetup();setChoosing(false)}} onQuickComplete={saveQuick}/></div>}
  <div hidden={showChoice} style={showChoice?{display:'none'}:undefined} role={step === 0 ? 'main' : undefined} className="detail-shell budget-detail budget-setup-screen" data-setup-step={step} data-back-preserves-input={hasChoice || step === 1}>{step === 0 && <Header title="" onBack={leaveFixed} />}

    {readOnly && <p role="alert">현재 월만 예산을 준비할 수 있어요.</p>}
    {!draft && !readOnly && <QueryStatus loading={loading} error={error} retry={() => setAttempt(value => value + 1)} />}
    {draft && <form autoComplete="off" hidden={step !== 0} className="record-form setup-form" onSubmit={save} noValidate>
      <fieldset className="form-fields setup-fields" disabled={blocked}>
        <div className="setup-content" ref={content}>
          <section className="setup-panel setup-fixed" aria-label="고정비 설정" hidden={step !== 0}>
            <div className="setup-panel-head"><h2 ref={fixedTitle} tabIndex={-1}>매월 일정하게 나가는<br/>고정비를 추가해주세요.</h2></div>
            <div className="setup-item-list">
              {rows.map(({ key, item, amount }, index) => <section className="budget-setup-item" key={key} tabIndex={-1}>
                {confirmedItems[key] === itemSignature(item,amount) ? <div className="setup-saved-row">
                  <span className="setup-saved-name"><b>{item.name.trim()}</b><small>{item.categoryId ? <SavedCategoryName id={item.categoryId}/> : '미분류'}</small></span>
                  <strong>{won(budgetAmount(amount))}원</strong>
                  <div className="setup-saved-actions">
                    <button className="secondary-button" type="button" aria-label={`항목 수정`} onClick={event => { event.currentTarget.closest<HTMLElement>('.budget-setup-item')?.focus(); setConfirmedItems(previous => { const next={...previous}; delete next[key]; return next }) }}>수정</button>
                    <button className="delete-button" type="button" aria-label={`항목 삭제`} onClick={() => { setError(''); setRows(previous => previous.filter(row => row.key !== key)) }}>삭제</button>
                  </div>
                </div> : <>

                <label className="field"><span>항목명</span><ClearableInput clearLabel={`고정비 ${index + 1}번 항목명 지우기`} autoFocus={!item.name && index === rows.length - 1} value={item.name} placeholder="예: 월세" onChange={event => change(key, { name: event.target.value })}  onClear={()=>change(key, { name: '' })}/></label>
                <CategoryPicker value={item.categoryId} onChange={categoryId => change(key, { categoryId })} scope="fixedBudget" />
                <label className="field"><span>예산 금액</span><MoneyInput clearLabel={`고정비 ${index + 1}번 예산 금액 지우기`} aria-label="예산 금액" value={amount} onValueChange={amount => { setError(''); setRows(previous => previous.map(row => row.key === key ? { ...row, amount } : row)) }} /></label>
                <button className="secondary-button" type="button" disabled={blocked || confirmedItems[key] === itemSignature(item,amount)} onClick={event => { confirmItem(key); event.currentTarget.closest<HTMLElement>('.budget-setup-item')?.focus() }}>항목 저장</button>

                <button className="delete-button" type="button" onClick={() => { setError(''); setRows(previous => previous.filter(row => row.key !== key)) }}>항목 삭제</button>
                </>}
              </section>)}
            </div>
            <button className="primary-button add-budget" type="button" onClick={() => { setError(''); setRows(previous => [...previous, { key: sequence.current++, item: { id: null, name: '', categoryId: null, amount: null }, amount: '' }]) }}>+ 고정비 추가</button>
          </section>

        </div>
        {error && <p className="query-status setup-error" role="alert">{error}</p>}
        <div className="setup-actions">
          <div className="setup-action-buttons">
            <button className="primary-button" type="submit">다음</button>
          </div>
        </div>
      </fieldset>
    </form>}
    {draft && step === 1 && <DetailedLivingBudgetFlow month={month} target={target} setTarget={setTarget} livingBudget={livingBudget} setLivingBudget={value => { setError(''); setLivingBudget(value) }} mode={mode} modeSelected={modeSelected} setMode={value => { setError(''); setMode(value); setModeSelected(true) }} startDate={livingBudgetStartDate} setStartDate={value => { setError(''); setLivingBudgetStartDate(value) }} startEditable={draft.livingBudgetStartDateEditable} disabled={blocked} saving={saving} error={error} onBack={previous} onSave={event => { void save(event) }}/>}
  </div></>
}

function SavedCategoryName({id}:{id:string}) {
 const query=useDataQuery('categories:fixedBudget:',api=>api.getCategories({scope:'fixedBudget'}))
 return <>{query.data?.find(category=>category.id===id)?.name ?? (query.data || query.error?'카테고리 확인 불가':'카테고리 확인 중…')}</>
}
