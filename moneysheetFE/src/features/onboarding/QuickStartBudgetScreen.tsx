import { useEffect, useRef, useState } from 'react'
import MoneyInput from '../../components/MoneyInput'
import { budgetAmount } from '../budget/budgetInput'
import { errorMessage } from '../../data/DataProvider'

export default function QuickStartBudgetScreen({ amount, onAmountChange, onBack, onNext }: {
 amount: string; onAmountChange: (value: string) => void; onBack: () => void; onNext: (target: number) => void;
}) {
 const [failure, setFailure] = useState('')
 const next = () => { try { onNext(budgetAmount(amount)); setFailure('') } catch (error) { setFailure(errorMessage(error)) } }
 const heading = useRef<HTMLHeadingElement>(null)
 useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
 return <main className="detail-shell quick-start-screen" aria-label="빠른 시작">
  <button type="button" className="icon-button quick-start-back" aria-label="시작하기로 돌아가기" onClick={onBack}>
   <svg viewBox="0 0 24 24" width="24" height="24" className="icon" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
  </button>
  <div className="quick-start-content">
   <h1 ref={heading} tabIndex={-1} id="quick-start-title">월 예산을 적어주세요</h1>
   <p id="quick-start-help" className="quick-start-help">월 예산은 언제든 변경할 수 있습니다.</p>
   <div className="quick-start-amount">
    <MoneyInput aria-labelledby="quick-start-title" aria-describedby="quick-start-help" value={amount} onValueChange={onAmountChange} placeholder="0" autoComplete="off" maxLength={14}/>
    <span>원</span>
   </div>
   <button type="button" className="primary-button quick-start-complete" onClick={next}>다음</button>
   {failure && <p className="field-error" role="alert">{failure}</p>}
  </div>
 </main>
}
