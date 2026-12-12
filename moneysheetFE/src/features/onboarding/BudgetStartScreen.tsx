import { useState } from 'react'
import QuickStartBudgetScreen from './QuickStartBudgetScreen'
import { useTheme } from '../../theme/theme'

export default function BudgetStartScreen({ onDetailedSetup }: { onDetailedSetup: () => void }) {
 const theme = useTheme()
 const [quickStart, setQuickStart] = useState(false)
 const [amount, setAmount] = useState('')
 if (quickStart) return <QuickStartBudgetScreen amount={amount} onAmountChange={setAmount} onBack={() => setQuickStart(false)}/>
 return <main className="detail-shell budget-start-screen" aria-label="시작하기">
  <div className="budget-start-content">
   <div className="budget-start-welcome">
    <img src={import.meta.env.BASE_URL + `brand/moneysheet-logo${theme === 'dark' ? '-dark' : ''}.svg`} alt="" width="1200" height="360"/>
    <h1>머니시트에 오신 것을<br/>환영합니다</h1>
   </div>
  <div className="budget-start-actions">
   <button type="button" className="primary-button" onClick={() => setQuickStart(true)}>빠른 시작</button>
   <button type="button" className="secondary-button" onClick={onDetailedSetup}>예산 상세 설정</button>
  </div>
  </div>
 </main>
}
