import { useEffect, useRef, useState } from 'react'
import MoneyInput from '../../components/MoneyInput'
import { budgetAmount } from '../budget/budgetInput'
import { errorMessage } from '../../data/DataProvider'

export default function QuickStartBudgetScreen({ amount, onAmountChange, onBack, onNext, title = '월 예산을 적어주세요', disabled = false, screenLabel = '빠른 시작', backLabel = '시작하기로 돌아가기' }: {
 amount: string; onAmountChange: (value: string) => void; onBack: () => void; onNext: (target: number) => void; disabled?: boolean; title?: string; screenLabel?: string; backLabel?: string;
}) {
 const [failure, setFailure] = useState('')
 const next = () => { if(disabled)return; try { onNext(budgetAmount(amount)); setFailure('') } catch (error) { setFailure(errorMessage(error)) } }
 const heading = useRef<HTMLHeadingElement>(null)
 useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
 return <main className="detail-shell quick-start-screen" aria-label={screenLabel} data-back-preserves-input="true">
  <button type="button" className="icon-button quick-start-back" aria-label={backLabel} data-back-navigation disabled={disabled} onClick={()=>{if(!disabled)onBack()}}>
   <svg viewBox="0 0 24 24" width="24" height="24" className="icon" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
  </button>
  <div className="quick-start-content">
   <h1 ref={heading} tabIndex={-1} id="quick-start-title">{title}</h1>
   <p id="quick-start-help" className="quick-start-help">월 예산은 언제든 변경할 수 있습니다.</p>
   <div className="quick-start-amount">
    <MoneyInput disabled={disabled} aria-labelledby="quick-start-title" aria-describedby="quick-start-help" value={amount} onValueChange={onAmountChange} placeholder="0" autoComplete="off" maxLength={14}/>
   </div>
   <button type="button" className="primary-button quick-start-complete" disabled={disabled} onClick={next}>다음</button>
   {failure && <p className="field-error" role="alert">{failure}</p>}
  </div>
 </main>
}
