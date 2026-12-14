import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import MoneyInput from '../../components/MoneyInput'
import { budgetAmount } from '../budget/budgetInput'
import { errorMessage } from '../../data/DataProvider'
import { won } from '../../utils/money'
import type { FoodAmounts } from '../budget/FoodSettingsFields'
import { monthDayCounts, monthlyFoodTotal, recommendDailyFood, type DailyFoodAmounts } from './quickBudgetRecommendation'

export default function QuickBudgetRecommendationScreen({ month, target, onBack, onComplete, values, onValuesChange, showTransferNotice = true, enforceMonthlyLimit = true, backLabel, onAdvanceLayout }: {
 month: string; target: number; onBack: () => void; onComplete: (food: DailyFoodAmounts) => Promise<void>; values?: FoodAmounts; onValuesChange?: (value: FoodAmounts) => void; showTransferNotice?: boolean; enforceMonthlyLimit?: boolean; backLabel?: string; onAdvanceLayout?: (height: number) => void;
}) {
 const [localAmounts, setLocalAmounts] = useState(() => {
  if (values) return values
  const food = recommendDailyFood(month, target)
  return { weekday: food.weekday.toLocaleString('ko-KR'), saturday: food.saturday.toLocaleString('ko-KR'), sunday: food.sunday.toLocaleString('ko-KR') }
 })
 const amounts = values ?? localAmounts
 const setAmounts = (change: (previous: FoodAmounts) => FoodAmounts) => { const next = change(amounts); if (onValuesChange) onValuesChange(next); else setLocalAmounts(next) }
 const [transfer, setTransfer] = useState(false), [moving, setMoving] = useState(false)
 const content = useRef<HTMLDivElement>(null), amountElement = useRef<HTMLElement>(null)
 const previousAmount = useRef<DOMRect | null>(null), contentHeight = useRef(0)
 const startButton = useRef<HTMLButtonElement>(null), buttonTop = useRef(0)
 const [failure, setFailure] = useState(''), [saving, setSaving] = useState(false)
 const working = useRef(false), heading = useRef<HTMLHeadingElement>(null)
 useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
 const counts = monthDayCounts(month)
 let food: DailyFoodAmounts | null = null
 try { food = { weekday: budgetAmount(amounts.weekday), saturday: budgetAmount(amounts.saturday), sunday: budgetAmount(amounts.sunday) } } catch { /* Keep edits visible until valid. */ }
 const total = food ? monthlyFoodTotal(counts, food) : null
 const totalValid = total !== null && (!enforceMonthlyLimit || total <= 9999999999)
 useLayoutEffect(() => {
  if (!transfer || !amountElement.current || !previousAmount.current) return
  heading.current?.focus({ preventScroll: true })
  const element = amountElement.current, before = previousAmount.current, after = element.getBoundingClientRect()
  if (!element.animate) { setMoving(false); return }
  const animation = element.animate([
   { transform: `translate(${before.left-after.left}px, ${before.top-after.top}px) scale(${before.width/after.width}, ${before.height/after.height})` },
   { transform: 'translate(0, 0) scale(1, 1)' },
  ], { duration: 1050, easing: 'cubic-bezier(.4, 0, .6, 1)' })
  let active = true
  void animation.finished.then(() => { if (active) setMoving(false) }).catch(() => {})
  return () => { active = false; animation.cancel() }
 }, [transfer])
 const showTransfer = () => {
  if (!totalValid || working.current || moving) return
  previousAmount.current = amountElement.current?.getBoundingClientRect() ?? null
  const contentBounds = content.current?.getBoundingClientRect()
  contentHeight.current = contentBounds?.height ?? 0
  buttonTop.current = (startButton.current?.getBoundingClientRect().top ?? 0) - (contentBounds?.top ?? 0)
  setFailure(''); setMoving(true); setTransfer(true)
 }
 const save = async () => {
  if (working.current || moving || !food || !totalValid) return
  working.current = true; setSaving(true); setFailure('')
  try { onAdvanceLayout?.(content.current?.getBoundingClientRect().height ?? 0); await onComplete(food) } catch (error) { setFailure(errorMessage(error)) }
  finally { working.current = false; setSaving(false) }
 }
 return <main className="detail-shell quick-recommend-screen" aria-label={transfer ? "예산 이동 안내" : "하루 예산 추천"} data-step={transfer ? "transfer" : "recommend"} data-moving={moving}>
  <button type="button" className="icon-button quick-start-back" aria-label={backLabel ?? (transfer ? "예산 편성으로 돌아가기" : "월 예산 다시 입력")} disabled={saving || moving} onClick={() => { if (transfer) { setTransfer(false); setFailure('') } else onBack() }}><svg viewBox="0 0 24 24" width="24" height="24" className="icon" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
  <div ref={content} className="quick-recommend-content" style={transfer ? { minHeight: contentHeight.current } : undefined}>
   <div className="quick-recommend-editor" hidden={transfer}>
   <header><h1 ref={heading} tabIndex={-1}>이렇게 편성해 보세요</h1></header>
   <p className="quick-recommend-edit-hint">하루에 쓸 식비와 생활비를 기준으로 편집해 보세요.</p>
   <fieldset className="quick-recommend-fields" disabled={saving}>
    {([['월 ~ 금 하루 예산', 'weekday'], ['토요일 하루 예산', 'saturday'], ['일요일 하루 예산', 'sunday']] as const).map(([label, key]) => <label key={key} data-day={key}><span>{label.split('하루')[0]}<strong>하루</strong> 예산</span><div><MoneyInput aria-label={label} value={amounts[key]} onValueChange={value => { setAmounts(previous => ({ ...previous, [key]: value })); setFailure('') }} required maxLength={14}/><span>원</span></div></label>)}
   </fieldset>
   </div>
   <section className="quick-recommend-summary" aria-label="편성된 월 예산" aria-live="polite">
    <span hidden={transfer}>편성된 월 예산</span><strong ref={amountElement}>{totalValid ? won(total!) + '원' : '금액 확인'}</strong>
    {transfer && <h1 ref={heading} tabIndex={-1}>이 편성되었어요!</h1>}
   </section>
   {transfer && <p className="quick-transfer-message">이번달 사용할 예산을<br/><strong>메인 계좌로 옮겨주세요!</strong></p>}
   {failure && <p className="field-error" role="alert">{failure}</p>}
   {!totalValid && <p className="field-error" role="status">{enforceMonthlyLimit ? '하루 예산은 1원 이상, 월 합계는 9,999,999,999원 이하로 입력해 주세요.' : '하루 예산을 1원 이상 9,999,999,999원 이하로 입력해 주세요.'}</p>}
   <button ref={startButton} style={transfer ? { position: 'absolute', top: buttonTop.current, left: 0, width: '100%', margin: 0 } : undefined} className="primary-button quick-start-complete" type="button" disabled={saving || moving || !totalValid} aria-busy={saving} onClick={() => { if (transfer || !showTransferNotice) void save(); else showTransfer() }}>{saving ? '저장 중…' : transfer ? '완료' : '다음'}</button>
  </div>
 </main>
}
