import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DataProvider } from '../../src/data/DataProvider'
import { createMockDataAccess } from '../../src/data/mock/createMockDataAccess'
import BudgetSetupScreen from '../../src/features/budget/BudgetSetupScreen'
import { OnboardingProvider } from '../../src/features/onboarding/OnboardingProvider'
import { currentMonth } from '../../src/utils/date'
import { initializeTheme } from '../../src/theme/theme'
import { initializeFontSize } from '../../src/theme/fontSize'
import '../../src/index.css'
import '../../src/styles/visual-theme.css'
import '../../src/theme/theme.css'
import '../../src/theme/retro.css'

initializeTheme()
initializeFontSize()
const key = 'moneysheet:onboarding:v1:budget-start-preview'
localStorage.removeItem(key)
localStorage.removeItem(key + ':welcome')
const api = createMockDataAccess()
const month = currentMonth()
api.prepareBudget = async () => ({ month, status: 'draft', foodStartDateEditable: true, copiedFromMonth: null,
 items: [], foodStartDate: month + '-01', food: { paymentMode: 'threeInstallments', weekday: null, saturday: null, sunday: null } })

createRoot(document.getElementById('root')!).render(<StrictMode>
 <div className="prototype"><div className="phone-frame">
  <DataProvider implementation={api}><OnboardingProvider userId="budget-start-preview">
   <BudgetSetupScreen month={month} onDone={() => {}} onCancel={() => {}}/>
  </OnboardingProvider></DataProvider>
 </div></div>
</StrictMode>)
