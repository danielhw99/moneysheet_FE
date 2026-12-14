import { useState } from 'react'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import QuickStartBudgetScreen from './QuickStartBudgetScreen'
import QuickBudgetRecommendationScreen from './QuickBudgetRecommendationScreen'
import type { FoodAmounts } from '../budget/FoodSettingsFields'
import { recommendDailyFood, type DailyFoodAmounts } from './quickBudgetRecommendation'
import { useTheme } from '../../theme/theme'

export default function BudgetStartScreen({ month, onDetailedSetup, onQuickComplete }: { month: string; onDetailedSetup: () => void; onQuickComplete: (food: DailyFoodAmounts) => Promise<void> }) {
 const theme = useTheme()
 const [quickStart, setQuickStart] = useState(false)
 const [amount, setAmount] = useState('')
 useUnsavedChanges(amount !== '')
 const [target, setTarget] = useState<number | null>(null)
 const [editedFood, setEditedFood] = useState<FoodAmounts>()
 const [recommendedTarget, setRecommendedTarget] = useState<number | null>(null)
 if (quickStart && target !== null) return <QuickBudgetRecommendationScreen month={month} target={target} values={editedFood} onValuesChange={setEditedFood} onBack={() => setTarget(null)} onComplete={onQuickComplete}/>
 if (quickStart) return <QuickStartBudgetScreen amount={amount} onAmountChange={setAmount} onBack={() => setQuickStart(false)} onNext={value => {
  if (value !== recommendedTarget) {
   const food = recommendDailyFood(month, value)
   setEditedFood({weekday:String(food.weekday),saturday:String(food.saturday),sunday:String(food.sunday)})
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
   <button type="button" className="primary-button" onClick={() => setQuickStart(true)}>빠른 시작</button>
   <button type="button" className="secondary-button" onClick={onDetailedSetup}>예산 상세 설정</button>
  </div>
  </div>
 </main>
}
