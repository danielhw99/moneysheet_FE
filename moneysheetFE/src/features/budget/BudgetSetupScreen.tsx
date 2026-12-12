import { useDataQuery } from '../../data/useDataQuery'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import { useOnboarding } from '../onboarding/OnboardingProvider'
import SetupGuide from '../onboarding/SetupGuide'
import BudgetStartScreen from '../onboarding/BudgetStartScreen'
import type { DailyFoodAmounts } from '../onboarding/quickBudgetRecommendation'
import { useEffect, useRef, useState } from 'react'
import QueryStatus from '../../components/QueryStatus'
import Header from '../../components/Header'
import FoodSettingsFields from './FoodSettingsFields'
import type { FoodPaymentMode } from '../../data/models'
import MoneyInput from '../../components/MoneyInput'
import CategoryPicker from '../../components/CategoryPicker'
import { errorMessage, useDataAccess } from '../../data/DataProvider'
import type { BudgetPreparation, DraftItem } from '../../data/budgetApi'
import { foodStartPreview } from './foodStartPreview'
import { won } from '../../utils/money'
import { validDate,localDateValue } from '../../utils/date'
import { currentMonth } from '../../utils/date'
import { budgetAmount } from './budgetInput'

type Row = { key: number; item: DraftItem; amount: string }
export default function BudgetSetupScreen({ month, onDone, onCancel }: { month: string; onDone: (saved: boolean) => void; onCancel: () => void }) {
  const { mutate, pending } = useDataAccess()
  const guide = useOnboarding()
  const beginSetup = guide?.beginSetup
  const [draft, setDraft] = useState<BudgetPreparation | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [confirmedItems, setConfirmedItems] = useState<Record<number,string>>({})
  const itemSignature = (item: DraftItem, amount: string) => JSON.stringify([item.name.trim(),item.categoryId,amount.replace(/,/g, "")])
  const [mode,setMode]=useState<FoodPaymentMode>('threeInstallments')
  const [foodStartDate,setFoodStartDate]=useState('')
  const [food, setFood] = useState({ weekday: '', saturday: '', sunday: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [step, setStep] = useState<0 | 1>(0)
  const working = useRef(false)
  const content = useRef<HTMLDivElement>(null)
  const fixedTitle = useRef<HTMLHeadingElement>(null)
  const foodTitle = useRef<HTMLHeadingElement>(null)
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
      setMode(value.food.paymentMode)
      setFoodStartDate(value.foodStartDate)
      setRows(value.items.map(item => ({ key: sequence.current++, item, amount: item.amount === null ? '' : String(item.amount) })))
      setFood({ weekday: value.food.weekday === null ? '' : String(value.food.weekday), saturday: value.food.saturday === null ? '' : String(value.food.saturday), sunday: value.food.sunday === null ? '' : String(value.food.sunday) })
    }).catch(error => { if (active) setError(errorMessage(error)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [month, readOnly, attempt, mutate, beginSetup])
  useEffect(() => {
    if (!draft) return
    if (content.current) content.current.scrollTop = 0
    const title = step === 0 ? fixedTitle : foodTitle
    title.current?.focus({ preventScroll: true })
  }, [step, draft, guide?.welcomeSeen])
  const fixedItems = () => rows.map(({ item, amount }, index) => {
    if (!item.name.trim() || [...item.name.trim()].length > 100) throw new Error(`고정비 ${index + 1}: 항목명을 1~100자로 입력해 주세요.`)
    try { return { ...item, name: item.name.trim(), amount: budgetAmount(amount) } }
    catch (error) { throw new Error(`고정비 ${index + 1}: ${errorMessage(error)}`) }
  })
  useUnsavedChanges(!!draft && (mode !== draft.food.paymentMode || foodStartDate !== draft.foodStartDate || JSON.stringify(rows.map(row => ({name:row.item.name,categoryId:row.item.categoryId,amount:row.amount.replace(/,/g, '')}))) !== JSON.stringify(draft.items.map(item => ({name:item.name,categoryId:item.categoryId,amount:item.amount === null ? '' : String(item.amount)}))) || (['weekday','saturday','sunday'] as const).some(key => food[key].replace(/,/g, '') !== (draft.food[key] === null ? '' : String(draft.food[key])))))
  const preview=foodStartPreview(month,foodStartDate,food,mode)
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
    setError('')
    try {
      let items: ReturnType<typeof fixedItems>
      try { items = fixedItems() } catch (error) { setStep(0); throw error }
      if(!validDate(foodStartDate)||foodStartDate.slice(0,7)!==month||foodStartDate>localDateValue(new Date())||(!draft.foodStartDateEditable&&foodStartDate!==draft.foodStartDate))throw new Error('식비 시작일을 확인해 주세요.')
      working.current = true; setSaving(true)
      await mutate(api => api.setupBudget(month, { items, foodStartDate,food: {paymentMode:mode,weekday:budgetAmount(food.weekday),saturday:budgetAmount(food.saturday),sunday:budgetAmount(food.sunday)} }))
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
  const saveQuick = async (food: DailyFoodAmounts) => {
    if (blocked || !draft || working.current) throw new Error('잠시 후 다시 시도해 주세요.')
    working.current = true; setSaving(true)
    try {
      await mutate(api => api.setupBudget(month, { items: [], foodStartDate: month + '-01', food: { paymentMode: 'monthStart', ...food } }))
      onDone(true)
    } finally { working.current = false; setSaving(false) }
  }
  if(draft && guide?.stage==='setup' && !guide.welcomeSeen) return <BudgetStartScreen month={month} onDetailedSetup={guide.startSetup} onQuickComplete={saveQuick}/>
  return <main className="detail-shell budget-detail budget-setup-screen" data-back-preserves-input={step === 1}><Header title="월 예산 준비" onBack={() => { if (working.current) return; if (step === 1) previous(); else onCancel() }} />
    {readOnly && <p role="alert">현재 월만 예산을 준비할 수 있어요.</p>}
    {!draft && !readOnly && <QueryStatus loading={loading} error={error} retry={() => setAttempt(value => value + 1)} />}
    {draft && <form className="record-form setup-form" onSubmit={save} noValidate>
      <fieldset className="form-fields setup-fields" disabled={blocked}>
        <ol className="setup-progress" aria-label="예산 준비 단계">
          <li aria-current={step === 0 ? 'step' : undefined}><span>1</span>고정비</li>
          <li aria-current={step === 1 ? 'step' : undefined}><span>2</span>식비</li>
        </ol>
        <div className="setup-content" ref={content}>
        <p className="setup-month">{month} 예산 준비</p>
        <SetupGuide />
        {draft.copiedFromMonth && <p className="notice">{draft.copiedFromMonth} 예산을 불러왔어요. 확인하고 저장해 주세요.</p>}
          <section className="setup-panel setup-fixed" aria-label="고정비 설정" hidden={step !== 0}>
            <div className="setup-panel-head"><h2 ref={fixedTitle} tabIndex={-1}>고정비 설정 <small>월세·통신비처럼 매달 정해진 지출을 추가하세요.</small></h2></div>
            <p className="form-help">📢고정비는 언제든지 추가·수정·삭제할 수 있어요.<br/>❓등록된 고정비는 매달 유지됩니다.</p>
            {rows.some(row => confirmedItems[row.key] === itemSignature(row.item,row.amount)) && <p className="form-help" role="status">⚠️아래 항목은 다음페이지에 있는 ‘예산 저장’ 버튼을 눌러야 최종 저장됩니다.</p>}
            <div className="setup-item-list">
              {rows.length === 0 && <p className="budget-empty">등록한 고정비가 없습니다.<br/>고정비 추가 버튼으로 고정비를 등록하세요.</p>}
              {rows.map(({ key, item, amount }, index) => <section className="budget-setup-item" key={key} tabIndex={-1}>
                {confirmedItems[key] === itemSignature(item,amount) ? <div className="setup-saved-row">
                  <span className="setup-saved-name"><b>{item.name.trim()}</b><small>{item.categoryId ? <SavedCategoryName id={item.categoryId}/> : '미분류'}</small></span>
                  <strong>{won(budgetAmount(amount))}원</strong>
                  <div className="setup-saved-actions">
                    <button className="secondary-button" type="button" aria-label={`항목 수정`} onClick={event => { event.currentTarget.closest<HTMLElement>('.budget-setup-item')?.focus(); setConfirmedItems(previous => { const next={...previous}; delete next[key]; return next }) }}>수정</button>
                    <button className="delete-button" type="button" aria-label={`항목 삭제`} onClick={() => { setError(''); setRows(previous => previous.filter(row => row.key !== key)) }}>삭제</button>
                  </div>
                </div> : <>

                <label className="field"><span>항목명</span><input autoFocus={!item.name && index === rows.length - 1} value={item.name} placeholder="예: 월세" onChange={event => change(key, { name: event.target.value })} /></label>
                <CategoryPicker value={item.categoryId} onChange={categoryId => change(key, { categoryId })} scope="fixedBudget" />
                <label className="field"><span>예산 금액</span><MoneyInput value={amount} onValueChange={amount => { setError(''); setRows(previous => previous.map(row => row.key === key ? { ...row, amount } : row)) }} /></label>
                <button className="secondary-button" type="button" disabled={blocked || confirmedItems[key] === itemSignature(item,amount)} onClick={event => { confirmItem(key); event.currentTarget.closest<HTMLElement>('.budget-setup-item')?.focus() }}>항목 저장</button>

                <button className="delete-button" type="button" onClick={() => { setError(''); setRows(previous => previous.filter(row => row.key !== key)) }}>항목 삭제</button>
                </>}
              </section>)}
            </div>
            <button className="primary-button add-budget" type="button" onClick={() => { setError(''); setRows(previous => [...previous, { key: sequence.current++, item: { id: null, name: '', categoryId: null, amount: null }, amount: '' }]) }}>+ 고정비 추가</button>
          </section>
          <section className="setup-panel setup-food" aria-label="식비 설정" hidden={step !== 1}>
            <div className="setup-panel-head"><h2 ref={foodTitle} tabIndex={-1}>식비 설정 <small>Moneysheet 만의 월 식비 예산 세팅 안내입니다.</small></h2></div>
            <label className="field"><span>첫 달 사용 시작일을 선택하세요</span><input type="date" aria-label="식비 시작일" aria-describedby="food-start-help" required value={foodStartDate} min={month+'-01'} max={localDateValue(new Date())} disabled={blocked||!draft.foodStartDateEditable} onChange={e=>{setError('');setFoodStartDate(e.target.value)}} /></label>
            <p id="food-start-help" className="form-help">📍Moneysheet를 시작한 첫 달 식비 시작일을 결정해주세요.<br/>오늘이 1일이 아니라면, 다음 달 부터는 자동으로 1일부터 적용돼요.</p>
            <FoodSettingsFields mode={mode} setMode={value=>{setError('');setMode(value)}} amounts={food} setAmounts={value=>{setError('');setFood(value)}} disabled={blocked}/>
            {preview&&<aside className="notice" aria-label="식비 예상 금액">이번 달 식비 예산 {won(preview.total)}원 · 첫 반영 금액 {won(preview.first)}원</aside>}
          </section>
        </div>
        {error && <p className="query-status setup-error" role="alert">{error}</p>}
        <div className="setup-actions"><p className="form-help">{step === 0 ? '다시 고정비 설정 단계로 돌아올 수 있어요.' : '언제든 식비 예산을 수정할 수 있습니다.'}</p>
          <div className="setup-action-buttons">
            {step === 1 && <button className="secondary-button" type="button" onClick={previous}>이전</button>}
            {step === 0 ? <button className="primary-button" type="submit">다음</button> : <button className="primary-button" type="submit" aria-busy={saving}>{saving ? '저장 중…' : '예산 저장'}</button>}
          </div>
        </div>
      </fieldset>
    </form>}
  </main>
}

function SavedCategoryName({id}:{id:string}) {
 const query=useDataQuery('categories:fixedBudget:',api=>api.getCategories({scope:'fixedBudget'}))
 return <>{query.data?.find(category=>category.id===id)?.name ?? (query.data || query.error?'카테고리 확인 불가':'카테고리 확인 중…')}</>
}
