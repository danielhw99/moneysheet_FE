import paymentOnceImage from '../../assets/budget/payment-once.svg'
import paymentSplitImage from '../../assets/budget/payment-split.svg'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import QuickStartBudgetScreen from '../onboarding/QuickStartBudgetScreen'
import QuickBudgetRecommendationScreen from '../onboarding/QuickBudgetRecommendationScreen'
import { recommendDailyLivingBudget } from '../onboarding/quickBudgetRecommendation'
import type { LivingBudgetAmounts } from './LivingBudgetSettingsFields'
import type { LivingBudgetPaymentMode } from '../../data/models'
import { budgetAmount } from './budgetInput'
import { livingBudgetStartPreview } from './livingBudgetStartPreview'
import { localDateValue } from '../../utils/date'
import { won } from '../../utils/money'

type Props = {
 month: string; target: string; setTarget: (value: string) => void;
 livingBudget: LivingBudgetAmounts; setLivingBudget: (value: LivingBudgetAmounts) => void;
 mode: LivingBudgetPaymentMode; modeSelected: boolean; setMode: (mode: LivingBudgetPaymentMode) => void;
 startDate: string; setStartDate: (value: string) => void; startEditable: boolean;
 disabled: boolean; saving: boolean; error: string; onBack: () => void; onSave: (event: FormEvent) => void;
}
export default function DetailedLivingBudgetFlow(props: Props) {
 const { month, target, setTarget, livingBudget, setLivingBudget, mode, modeSelected, setMode, startDate, setStartDate, startEditable, disabled, saving, error, onBack, onSave } = props
 const [page, setPage] = useState<'target' | 'daily' | 'payment' | 'start' | 'transfer' | 'schedule'>('target')
 const [dateError,setDateError]=useState('')
 const [reminderAllowed,setReminderAllowed]=useState(false)
 const recommendationHeight=useRef(0)
 const previousTarget = useRef(target.replace(/,/g, ''))
 const heading = useRef<HTMLHeadingElement>(null)
 useEffect(() => { if (page === 'payment' || page === 'start' || page === 'transfer' || page === 'schedule') heading.current?.focus({ preventScroll: true }) }, [page])
 const recommend = (amount: number) => {
  let valid = true
  try { budgetAmount(livingBudget.weekday); budgetAmount(livingBudget.saturday); budgetAmount(livingBudget.sunday) } catch { valid = false }
  if (!valid || previousTarget.current !== String(amount)) {
   const next = recommendDailyLivingBudget(month, amount)
   setLivingBudget({ weekday: next.weekday.toLocaleString('ko-KR'), saturday: next.saturday.toLocaleString('ko-KR'), sunday: next.sunday.toLocaleString('ko-KR') })
  }
  previousTarget.current = String(amount)
  setPage('daily')
 }
 if (page === 'target') return <QuickStartBudgetScreen title="한 달 생활 예산을 적어주세요" screenLabel="생활 예산 입력" backLabel="뒤로가기" amount={target} onAmountChange={setTarget} disabled={disabled} onBack={onBack} onNext={recommend}/>
 if (page === 'daily') return <QuickBudgetRecommendationScreen disabled={disabled} month={month} target={budgetAmount(target)} values={livingBudget} onValuesChange={setLivingBudget} showTransferNotice={false} enforceMonthlyLimit={false} onAdvanceLayout={height => {recommendationHeight.current=height}} backLabel="뒤로가기" onBack={() => setPage('target')} onComplete={async () => { setPage('payment') }}/>
 if (page === 'payment') return <main className="detail-shell budget-payment-screen" aria-label="예산 분배 방식">
  <button type="button" className="icon-button quick-start-back" aria-label="뒤로가기" disabled={disabled} onClick={() => setPage('daily')}><svg viewBox="0 0 24 24" width="24" height="24" className="icon" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
  <form onSubmit={event => { event.preventDefault(); if (!disabled && modeSelected) { if (mode === 'monthStart') { if (startEditable) setStartDate(month + '-01'); setPage('transfer') } else setPage('start') } }} noValidate className="budget-payment-content">
   <h1 ref={heading} tabIndex={-1}>예산을 어떻게 분배할까요?</h1>
   <fieldset className="budget-payment-options" disabled={disabled}><legend className="sr-only">생활 예산 분배 방식</legend>
    <label data-selected={modeSelected && mode === 'monthStart'}><input type="radio" name="budget-payment-mode" value="monthStart" checked={modeSelected && mode === 'monthStart'} onChange={() => setMode('monthStart')}/><img className="budget-payment-art" src={paymentOnceImage} alt="" width="52" height="52"/><span><strong>월초에 한 번에 생활 예산을 전부 입금</strong><small>예산을 나누어 입금하지 않고 한 번에 입금해요.</small></span></label>
    <label data-selected={modeSelected && mode === 'threeInstallments'}><input type="radio" name="budget-payment-mode" value="threeInstallments" checked={modeSelected && mode === 'threeInstallments'} onChange={() => setMode('threeInstallments')}/><img className="budget-payment-art" src={paymentSplitImage} alt="" width="52" height="52"/><span><strong>세 번에 나누어 생활 예산을 분할 입금</strong><small>1일, 11일, 21일에 예산을 나누어 입금해요.</small></span></label>
   </fieldset>
   <button type="submit" className="primary-button quick-start-complete" disabled={disabled || !modeSelected}>다음</button>
  </form>
 </main>
 const preview = livingBudgetStartPreview(month, startDate, livingBudget, mode)
 const [year, monthNumber] = month.split('-').map(Number)
 const nextMonth = new Date(year, monthNumber, 1)
 const nextMonthKey = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, '0')}`
 const nextMonthPreview = livingBudgetStartPreview(nextMonthKey, nextMonthKey + '-01', livingBudget, mode)
 const fullMonthPreview = livingBudgetStartPreview(month, month + '-01', livingBudget, mode)
 if (page === 'transfer') return <main className="detail-shell quick-recommend-screen" aria-label="예산 입금 안내" data-step="transfer">
  <button type="button" className="icon-button quick-start-back" aria-label="뒤로가기" disabled={disabled} onClick={() => setPage('payment')}><svg viewBox="0 0 24 24" width="24" height="24" className="icon" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
  <form onSubmit={onSave} noValidate className="quick-recommend-content" style={{minHeight:recommendationHeight.current}}>
   <section className="quick-recommend-summary" aria-label="편성된 월 예산"><strong>{preview ? won(preview.total) + '원' : '금액 확인'}</strong><h1 ref={heading} tabIndex={-1}>이 편성되었어요!</h1></section>
   <p className="quick-transfer-message">이번달 사용할 예산을<br/><strong>메인 계좌로 옮겨주세요!</strong></p>
   {error && <p className="field-error" role="alert">{error}</p>}
   <button type="submit" className="primary-button quick-start-complete" disabled={disabled || !preview} aria-busy={saving}><span className="budget-complete-label">{saving ? '저장 중…' : '완료'}</span></button>
  </form>
 </main>
 if (page === 'schedule' && preview) return <main className="detail-shell budget-payment-screen" aria-label="예산 입금 일정">
  <button type="button" className="icon-button quick-start-back" aria-label="뒤로가기" disabled={disabled} onClick={() => setPage('start')}><svg viewBox="0 0 24 24" width="24" height="24" className="icon" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
  <form onSubmit={onSave} noValidate className="budget-payment-content">
   <h1 ref={heading} tabIndex={-1}>이렇게 입금해 주세요</h1>
   <p className="budget-schedule-help">1일·11일·21일에 나누어 입금해요.<br/>이번 달은 아래 일정대로 Main 계좌로 옮겨 주세요.</p>
   <ol className="budget-schedule-list" aria-label="날짜별 생활 예산 입금액">{preview.payments.map((payment,index) => <li key={payment.date}><span className="budget-schedule-date"><time dateTime={payment.date}>{Number(payment.date.slice(5,7))}월 {Number(payment.date.slice(8))}일</time>{index===0&&<span className="budget-schedule-today">오늘 입금</span>}</span><strong>{won(payment.amount)}원</strong></li>)}</ol>
   <section className="budget-reminder-choice" aria-labelledby="budget-reminder-title">
    <div className="budget-reminder-checkbox"><h2 id="budget-reminder-title"><label htmlFor="budget-reminder-allowed">입금 날짜에 알림을 드려도 괜찮을까요?</label></h2><input id="budget-reminder-allowed" type="checkbox" checked={reminderAllowed} disabled={disabled} onChange={event => setReminderAllowed(event.target.checked)}/></div>
    <p>알림 기능은 준비 중이에요.</p>
   </section>
   <section className="quick-recommend-summary" aria-label="편성된 월 예산"><span>편성된 월 예산</span><strong>{won(preview.total)}원</strong></section>
   {error && <p className="field-error" role="alert">{error}</p>}
   <button type="submit" className="primary-button quick-start-complete" disabled={disabled} aria-busy={saving}><span className="budget-complete-label">{saving ? '저장 중…' : '완료'}</span></button>
  </form>
 </main>
 return <main className="detail-shell budget-payment-screen" aria-label="첫 관리 시작일">
  <button type="button" className="icon-button quick-start-back" aria-label="뒤로가기" disabled={disabled} onClick={() => setPage('payment')}><svg viewBox="0 0 24 24" width="24" height="24" className="icon" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
  <form onSubmit={event => { event.preventDefault(); if(disabled)return; if(!preview || startDate>localDateValue(new Date())){setDateError('생활 예산 시작일을 확인해 주세요.');return} setDateError('');setPage('schedule') }} noValidate className="budget-payment-content budget-start-date-content">
   <h1 ref={heading} tabIndex={-1}>언제부터 예산 책정할까요?</h1>
   <label className="field budget-payment-start"><input type="date" aria-label="생활 예산 시작일" value={startDate} min={month + '-01'} max={localDateValue(new Date())} required disabled={disabled || !startEditable} onChange={event => {setDateError('');setStartDate(event.target.value)}}/></label>
   {preview && <section className="quick-recommend-summary" aria-label="생활 예산 예상 금액"><span>편성된 월 예산</span><strong>{won(preview.total)}원</strong>{startDate !== month + '-01' && fullMonthPreview && nextMonthPreview && preview.total !== fullMonthPreview.total && <p className="budget-next-month-help">다음달 부터는 {won(nextMonthPreview.total)}원만큼 책정됩니다.</p>}</section>}
   {(dateError || error) && <p className="field-error" role="alert">{dateError || error}</p>}
   <button type="submit" className="primary-button quick-start-complete" disabled={disabled}>다음</button>
  </form>
 </main>
}
