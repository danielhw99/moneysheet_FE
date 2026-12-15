import { useState } from 'react'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import QuickStartBudgetScreen from './QuickStartBudgetScreen'
import QuickBudgetRecommendationScreen from './QuickBudgetRecommendationScreen'
import type { LivingBudgetAmounts } from '../budget/LivingBudgetSettingsFields'
import { recommendDailyLivingBudget, type DailyLivingBudgetAmounts } from './quickBudgetRecommendation'
import { useTheme } from '../../theme/theme'

export default function BudgetStartScreen({ month, onDetailedSetup, onQuickComplete, disabled = false }: { disabled?: boolean; month: string; onDetailedSetup: () => void; onQuickComplete: (livingBudget: DailyLivingBudgetAmounts) => Promise<void> }) {
 const theme = useTheme()
 const [quickStart, setQuickStart] = useState(false)
 const [amount, setAmount] = useState('')
 useUnsavedChanges(amount !== '')
 const [target, setTarget] = useState<number | null>(null)
 const [editedLivingBudget, setEditedLivingBudget] = useState<LivingBudgetAmounts>()
 const [recommendedTarget, setRecommendedTarget] = useState<number | null>(null)
 if (quickStart && target !== null) return <QuickBudgetRecommendationScreen disabled={disabled} month={month} target={target} values={editedLivingBudget} onValuesChange={setEditedLivingBudget} onBack={() => setTarget(null)} onComplete={onQuickComplete}/>
 if (quickStart) return <QuickStartBudgetScreen disabled={disabled} amount={amount} onAmountChange={setAmount} onBack={() => setQuickStart(false)} onNext={value => {
  if (value !== recommendedTarget) {
   const livingBudget = recommendDailyLivingBudget(month, value)
   setEditedLivingBudget({weekday:String(livingBudget.weekday),saturday:String(livingBudget.saturday),sunday:String(livingBudget.sunday)})
   setRecommendedTarget(value)
  }
  setTarget(value)
 }}/>
 return <main className="detail-shell budget-start-screen" aria-label="시작하기">
  <div className="budget-start-content">
   <div className="budget-start-welcome">
    <img src={import.meta.env.BASE_URL + `brand/moneysheet-logo${theme === 'dark' ? '-dark' : ''}.svg`} alt="" width="1200" height="360"/>
    <h1>머니시트에 오신 것을<br/>환영합니다</h1>
   </div>
  <div className="budget-start-actions">
   <button type="button" className="primary-button" disabled={disabled} onClick={() => setQuickStart(true)}>빠른 시작</button>
   <button type="button" className="secondary-button" disabled={disabled} onClick={onDetailedSetup}>예산 상세 설정</button>
  </div>
  </div>
 </main>
}
