import Daily from '../../src/features/daily/DailyScreen'
import Monthly from '../../src/features/monthly/MonthlyScreen'
import RecordList from '../../src/features/records/RecordList'
import { InstallPromptProvider } from '../../src/pwa/AutoInstallPrompt'
import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { DataProvider } from '../../src/data/DataProvider'
import { createMockDataAccess } from '../../src/data/mock/createMockDataAccess'
import BudgetSetupScreen from '../../src/features/budget/BudgetSetupScreen'
import AppSettings from '../../src/components/AppSettings'
import Header from '../../src/components/Header'
import GuideDialog from '../../src/features/onboarding/GuideDialog'
import QuickBudgetRecommendationScreen from '../../src/features/onboarding/QuickBudgetRecommendationScreen'
import { monthDayCounts, monthlyLivingBudgetTotal } from '../../src/features/onboarding/quickBudgetRecommendation'
import { OnboardingProvider, useOnboarding } from '../../src/features/onboarding/OnboardingProvider'
import { currentMonth } from '../../src/utils/date'
import { initializeTheme } from '../../src/theme/theme'
import { initializeFontSize } from '../../src/theme/fontSize'
import '../../src/features/analysis/analysis.css'
import '../../src/index.css'
import '../../src/styles/visual-theme.css'
import '../../src/theme/theme.css'
import '../../src/theme/retro.css'

initializeTheme()
initializeFontSize()
const key = 'moneysheet:onboarding:v1:budget-start-preview'
localStorage.removeItem(key)
localStorage.removeItem(key + ':welcome')
const previewNotice = new URLSearchParams(location.search).get('screen') === 'notice'
if (previewNotice) localStorage.setItem(key, 'overview')
const previewGuide = new URLSearchParams(location.search).get('screen') === 'guide'
const previewManual = new URLSearchParams(location.search).get('screen') === 'manual'
if (previewGuide) localStorage.setItem(key, 'tutorial')
const previewComplete = new URLSearchParams(location.search).get('screen') === 'complete'
if (previewComplete) localStorage.setItem(key, 'complete')
const previewRecommendation = new URLSearchParams(location.search).get('screen') === 'recommendation'
if (previewRecommendation) localStorage.setItem(key, 'setup')
if (new URLSearchParams(location.search).get('screen') === 'detailed') { localStorage.setItem(key, 'setup'); localStorage.setItem(key + ':welcome', 'seen') }
let previewPaymentMode: 'monthStart' | 'threeInstallments' = new URLSearchParams(location.search).get('payment') === 'threeInstallments' ? 'threeInstallments' : 'monthStart'
const api = createMockDataAccess()
const month = currentMonth()
if (new URLSearchParams(location.search).get('screen') === 'monthly-capture') {
 const getMonthly = api.getMonthly
 api.getMonthly = async requestedMonth => {
  const summary = await getMonthly(requestedMonth)
  const income = 2500000, extra = 180000
  const totalExpense = summary.basicTotal + extra
  return { ...summary, income, extra, totalExpense, net: income - totalExpense }
 }
}
// Fictional friend-settlement scene, only for the local guide capture.
if (new URLSearchParams(location.search).get('example') === 'settlement') {
 const originalDaily = api.getDaily
 const input = {date:month+'-14',time:'12:00',amount:10000,direction:'expense' as const,categoryId:null,completedOn:null}
 const ready = Promise.all([
  api.createRecord({kind:'transactions',managementMonth:month,input:{...input,title:'친구와 식사 · 내 몫',paymentMethodId:'2'}}),
  api.createRecord({kind:'memos',managementMonth:month,input:{...input,title:'친구 식사비 정산',paymentMethodId:null}}),
 ])
 api.getDaily = async date => { await ready; return originalDaily(date) }
}
api.prepareBudget = async () => ({ month, status: 'draft', livingBudgetStartDateEditable: true, copiedFromMonth: null,
 items: [], livingBudgetStartDate: month + '-01', livingBudget: { paymentMode: 'threeInstallments', weekday: null, saturday: null, sunday: null } })

api.setupBudget = async (month, input) => {
 previewPaymentMode = input.livingBudget.paymentMode
 const livingBudget = { weekday: input.livingBudget.weekday!, saturday: input.livingBudget.saturday!, sunday: input.livingBudget.sunday! }
 const total = monthlyLivingBudgetTotal(monthDayCounts(month), livingBudget)
 return { month, livingBudgetStartDate: input.livingBudgetStartDate, items: [], fixedTotal: 0, livingBudget: input.livingBudget, livingBudgetSummary: { total, installments: [total, 0, 0] } }
}

function Preview() {
 const guide = useOnboarding()
 const [ready, setReady] = useState(previewNotice || previewGuide || previewComplete)
 if (previewManual) return <><main className="detail-shell" aria-label="홈 미리보기"><Header title="홈"/><AppSettings openGuide={() => guide?.openManual()}/></main><GuideDialog paymentMode={previewPaymentMode}/></>
 if (new URLSearchParams(location.search).get('screen') === 'fixed-payment-capture') return <RecordList kind="fixed-pay" initialEntry="new" date={month+'-14'} go={() => {}} changeDate={() => {}}/>
 if (new URLSearchParams(location.search).get('screen') === 'monthly-capture') return <Monthly month={month} go={() => {}} changeMonth={() => {}} showNavigation={false}/>
 if (new URLSearchParams(location.search).get('screen') === 'daily-capture') return <InstallPromptProvider><Daily date={month+'-14'} go={() => {}}/></InstallPromptProvider>
 if (new URLSearchParams(location.search).get('screen') === 'menu') return <main className="detail-shell" aria-label="사용 가이드 위치 촬영"><Header title="홈"/><AppSettings openGuide={() => {}} openCategories={() => {}} openPaymentMethods={() => {}} openFixed={() => {}} openLivingBudget={() => {}}/></main>
 if (previewRecommendation && !ready) return <QuickBudgetRecommendationScreen month={month} target={300000} onBack={() => location.assign(location.pathname)} onComplete={async livingBudget => { await api.setupBudget(month, { items: [], livingBudgetStartDate: month + '-01', livingBudget: { paymentMode: 'monthStart', ...livingBudget } }); guide?.finishSetup(); setReady(true) }}/>
 return <>{ready ? <main className="detail-shell" aria-label="홈 미리보기"/> : <BudgetSetupScreen month={month} onDone={saved => { if (saved) guide?.finishSetup(); setReady(true) }} onCancel={() => location.assign(location.pathname)}/>}<GuideDialog paymentMode={previewPaymentMode}/></>
}

createRoot(document.getElementById('root')!).render(<StrictMode>
 <div className="prototype"><div className="phone-frame">
  <DataProvider implementation={api}><OnboardingProvider userId="budget-start-preview">
   <Preview/>
  </OnboardingProvider></DataProvider>
 </div></div>
</StrictMode>)
