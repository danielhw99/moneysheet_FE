import { useState } from 'react'
import type { DailyFoodAmounts } from './quickBudgetRecommendation'
import { won } from '../../utils/money'
import './budget-calendar.css'

export default function BudgetCalendarPreview({ month, amounts }: { month: string; amounts: DailyFoodAmounts | null }) {
 const [year, value] = month.split('-').map(Number)
 const days = new Date(year, value, 0).getDate(), offset = new Date(year, value - 1, 1).getDay()
 const [selected, setSelected] = useState(1)
 let sum = 0
 const dates = Array.from({ length: days }, (_, index) => {
  const day = index + 1, weekday = new Date(year, value - 1, day).getDay()
  const kind = weekday === 0 ? 'sunday' : weekday === 6 ? 'saturday' : 'weekday'
  const daily = amounts?.[kind] ?? 0
  sum += daily
  return { day, kind, daily, total: sum }
 })
 const current = dates[Math.min(selected, days) - 1]
 return <section className="budget-calendar" aria-label="하루 예산이 쌓이는 달력">
  <header><strong>하루씩 모이면</strong><span>{value}월</span></header>
  <div className="budget-calendar-week" aria-hidden="true">{['일','월','화','수','목','금','토'].map(day => <span key={day}>{day}</span>)}</div>
  <div className="budget-calendar-dates">
   {Array.from({ length: offset }, (_, index) => <span key={'blank-' + index} aria-hidden="true"/>)}
   {dates.map(date => <button key={date.day} type="button" data-kind={date.kind} aria-pressed={current.day === date.day} aria-label={`${value}월 ${date.day}일, 하루 예산 ${won(date.daily)}원, 누적 편성 ${won(date.total)}원`} onClick={() => setSelected(date.day)}><span>{date.day}</span><svg viewBox="0 0 30 16" aria-hidden="true"><rect x="1" y="1" width="28" height="14" rx="3" fill="currentColor" opacity=".12"/><rect x="1" y={15 - 14 * date.total / (sum || 1)} width="28" height={14 * date.total / (sum || 1)} rx="2" fill="currentColor"/></svg></button>)}
  </div>
  <div className="budget-calendar-detail" aria-live="polite"><span>{current.day}일 하루 예산 <strong>{amounts ? won(current.daily) + '원' : '—'}</strong></span><span>1일~{current.day}일 쌓인 예산 <strong>{amounts ? won(current.total) + '원' : '—'}</strong></span></div>
  <p>날짜를 눌러 확인해 보세요. 지출을 빼기 전 예산이에요.</p>
 </section>
}
