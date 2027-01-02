import {isEmailChangeReturn} from './features/account/emailChangeReturn'
import MyAccountMenu from './features/account/MyAccountMenu'
import {useSlideMotion} from './navigation/useSlideMotion'
import {screenSlideDirection} from './navigation/screenTransition'
import { PromotionVisibilityProvider } from './features/promotions/PromotionVisibility'
import PatchNotesScreen from './features/releaseNotes/PatchNotesScreen'
import { AppVersionProvider } from './version/AppVersionProvider'
import AppUpdateNotice from './version/AppUpdateNotice'
import { BackNavigation } from './navigation/BackNavigation'
import { InstallPromptProvider } from './pwa/AutoInstallPrompt'
import { OnboardingProvider, useOnboarding } from './features/onboarding/OnboardingProvider'
import { deferredFeature } from './components/deferredFeature'
import { useRef, useState } from 'react'
import type { Screen, DailyRecordKind, RecordEntry } from './types/navigation'
import My from './features/account/MyScreen'
import ProfileSettingsScreen from './features/account/ProfileSettingsScreen'
import ProfilePhotoScreen from './features/account/ProfilePhotoScreen'
import LivingBudgetSettingsScreen from './features/budget/LivingBudgetSettingsScreen'
import { localDateValue } from './utils/date'
import { DataProvider, useDataAccess } from './data/DataProvider'
import { AuthProvider, useAuth } from './features/auth/AuthProvider'
import type { AuthApi } from './features/auth/authApi'
import Home, { HomeMonthHeader } from './features/home/HomeScreen'
import Daily from './features/daily/DailyScreen'
import Monthly from './features/monthly/MonthlyScreen'
import RecordList from './features/records/RecordList'
import BottomNav from './components/BottomNav'
import DesktopNav from './components/DesktopNav'
import { useDesktopLayout } from './hooks/useDesktopLayout'
import AppSettings from './components/AppSettings'
import CategoryManagement, { CategorySettingsScreen } from './features/categories/CategoryManagementScreen'
import PaymentMethodManagement from './features/paymentMethods/PaymentMethodManagementScreen'
import QueryStatus from './components/QueryStatus'
import LoadingStatus from './components/LoadingStatus'
import { useBudgetQuery, useDataQuery } from './data/useDataQuery'
import { currentMonth } from './utils/date'

const DeferredGuideDialog = deferredFeature(() => import('./features/onboarding/GuideDialog'), '사용 가이드')
const DeferredAnalysis = deferredFeature(() => import('./features/analysis/MonthlyAnalysisScreen'), '월별 분석')
const DeferredAuth = deferredFeature(() => import('./features/auth/AuthFlow'), '로그인')
const DeferredBudget = deferredFeature(() => import('./features/budget/BasicBudgetScreen'), '기본지출')
const DeferredSettings = deferredFeature(() => import('./features/account/SettingsScreen'), '설정')

function Screens() {
  const [screen, setScreen] = useState<Screen>(()=>(isEmailChangeReturn()||new URLSearchParams(window.location.search).get('google')==='account')?'account':'home')
  const [setupReturnMonth,setSetupReturnMonth]=useState<string|null>(null)
  const [patchVersion,setPatchVersion]=useState<string|undefined>()
  const [patchOrigin,setPatchOrigin]=useState<Screen>('app-version')
  const [recordOrigin, setRecordOrigin] = useState<'home' | 'daily' | 'daily-panel'>('daily')
  const [recordEntry, setRecordEntry] = useState<RecordEntry | undefined>()
  const [recordDate, setRecordDate] = useState(() => localDateValue(new Date()))
  const [budgetLocks, setBudgetLocks] = useState<Record<string, boolean>>({})
  const { pending } = useDataAccess()
  const auth = useAuth(), guide = useOnboarding(), month = recordDate.slice(0, 7)
  const readiness = useBudgetQuery(month)
  const desktop = useDesktopLayout()
  const viaTab=useRef(false)
  const transitionRef=useSlideMotion<HTMLDivElement>(screen,previous=>{const skip=viaTab.current;viaTab.current=false;return desktop ? 'none' : screenSlideDirection(previous as Screen,screen,skip,patchOrigin)},true)
  const go = (next: Screen, menu = false) => {
    if (pending || auth.busy || next === 'login' || next === 'signup') return
    viaTab.current=menu
    if(next==='patch-notes'){setPatchOrigin(screen);setPatchVersion(undefined)}
    setRecordEntry(undefined)
    if (menu && next === 'daily') setRecordDate(localDateValue(new Date()))
    setScreen(next)
  }
  const openPatchNotes=(version:string)=>{if(pending||auth.busy)return;viaTab.current=false;setPatchOrigin(screen);setPatchVersion(version);setScreen('patch-notes')}
  const openRecord = (kind: DailyRecordKind, entry: RecordEntry) => {
    if (pending) return
    viaTab.current=false
    setRecordOrigin(!desktop ? 'daily' : screen === 'home' ? 'home' : 'daily-panel')
    setRecordEntry(entry)
    setScreen(kind)
  }
  const changeDate = (date: string) => { if (!pending) setRecordDate(date) }
  const changeMonth = (offset: number) => {
    if (pending) return
    const date = new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + offset, 1)
    const next = localDateValue(date).slice(0, 7)
    if (next <= currentMonth()) changeDate(next + '-01')
  }
  const setupNotice = <><p className="notice">이 월에는 완료된 예산이 없어요. 이번 달 예산을 먼저 설정해 주세요.</p><button className="primary-button" onClick={() => { changeDate(localDateValue(new Date())); go('basic') }}>이번 달 예산 설정</button></>
  const budgetSection = screen === 'basic-fixed' || screen === 'basic-living' ? screen : 'basic'
  const isBudgetScreen = screen === budgetSection
  const basic = <DeferredBudget key={month + budgetSection} onCancel={() => {setSetupReturnMonth(month);go('monthly')}} featureProps={{section:budgetSection, onCancelSetup:()=>{setSetupReturnMonth(month);go('monthly')}, go, month, locked:budgetLocks[month] ?? true, setLocked:locked => setBudgetLocks(previous => ({ ...previous, [month]: locked }))}} />
  const business = !['my','account','profile','profile-photo','settings','display-settings','service-terms','app-version','patch-notes','living-budget-settings','categories','fixed-categories','transaction-categories','payment-methods','analysis'].includes(screen)
  const panelOpen = !!recordEntry && recordOrigin === 'daily-panel'
  const daily = (editor?: React.ReactNode) => <Daily showNavigation={false} desktop={desktop} editor={editor} key={recordDate} go={go} date={recordDate} changeDate={changeDate} openRecord={openRecord} openPatchNotes={openPatchNotes} />
  let view: React.ReactNode, ownNavigation = false
  if (screen === 'my') { view = <My go={go} showNavigation={false} reserveNavigationSpace />; ownNavigation = true }
  else if (screen === 'account' || screen === 'settings' || screen === 'display-settings' || screen === 'service-terms' || screen === 'app-version') view = <DeferredSettings onCancel={() => go('my')} featureProps={{type:screen, go, busy:pending || auth.busy, accountMenu:<MyAccountMenu/>}}/>
  else if (screen === 'patch-notes') view = <PatchNotesScreen key={patchVersion ?? 'latest'} initialVersion={patchVersion} onBack={()=>go(patchOrigin)}/>
  else if (screen === 'profile') view = <ProfileSettingsScreen go={go}/>
  else if (screen === 'profile-photo') view = <ProfilePhotoScreen go={go}/>
  else if (screen === 'living-budget-settings') view = <LivingBudgetSettingsScreen key={month} month={month} go={go}/>
  else if (screen === 'categories') view = <CategorySettingsScreen go={go} />
  else if (screen === 'fixed-categories' || screen === 'transaction-categories') view = <CategoryManagement key={screen} scope={screen === 'fixed-categories' ? 'fixedBudget' : 'mainTransaction'} go={go} />
  else if (screen === 'payment-methods') view = <PaymentMethodManagement go={go} />
  else if (screen === 'analysis') view = <DeferredAnalysis onCancel={() => go('monthly')} featureProps={{ go, month, changeMonth:value=>changeDate(value+'-01') }}/>
  else if (screen === 'monthly' && setupReturnMonth === month) { view = <Monthly showNavigation={false} go={go} month={month} changeMonth={changeMonth} />; ownNavigation = true }
  else if (business && readiness.lastErrorCode === 'BUDGET_NOT_READY' && month === currentMonth()) view = basic
  else if (business && (!readiness.data || (readiness.error && !isBudgetScreen))) {
    if (screen === 'home') {
      view = <main className="app-shell"><section className="screen-content home-content">
        <HomeMonthHeader month={month} changeMonth={changeMonth} disabled={pending} onToday={desktop ? () => changeDate(localDateValue(new Date())) : undefined} />
        {readiness.errorCode === 'BUDGET_NOT_READY' ? <div className="home-readiness">{setupNotice}</div> : <QueryStatus {...readiness} />}
      </section></main>
      ownNavigation = true
    } else view = <main className="detail-shell workspace-status">
      <h1>자금 현황</h1><div className="sub-month"><button disabled={pending} onClick={() => changeMonth(-1)} aria-label="이전 월">◀</button><span>{month}</span><button disabled={pending || month >= currentMonth()} onClick={() => changeMonth(1)} aria-label="다음 월">▶</button></div>
      {readiness.errorCode === 'BUDGET_NOT_READY' ? setupNotice : <QueryStatus {...readiness} />}
    </main>
  }
  else if (isBudgetScreen) view = basic
  else if (screen === 'home') { view = <Home desktop={desktop} showNavigation={false} go={go} month={month} changeMonth={changeMonth} selectedDate={recordDate} selectDate={changeDate} openRecord={openRecord} openPatchNotes={openPatchNotes} />; ownNavigation = true }
  else if (screen === 'daily') { view = daily(); ownNavigation = true }
  else if (screen === 'monthly') { view = <Monthly showNavigation={false} go={go} month={month} changeMonth={changeMonth} />; ownNavigation = true }
  else if (screen === 'transactions' || screen === 'memos' || screen === 'fixed-pay' || screen === 'income' || screen === 'extra') {
    const records = <RecordList inPanel={panelOpen} key={`${screen}:${recordDate}:${recordEntry === 'new' ? 'new' : recordEntry?.id ?? 'list'}`} kind={screen} go={go} date={recordDate} changeDate={changeDate} initialEntry={recordEntry} onCloseEntry={() => go(recordOrigin === 'home' ? 'home' : 'daily')} />
    view = panelOpen ? daily(records) : records
    ownNavigation = panelOpen
  }
  const navScreen = guide?.guideOpen ? 'monthly'
    : screen==='patch-notes' ? (['home','daily','monthly'].includes(patchOrigin)?patchOrigin:'my')
    : ['my', 'profile', 'profile-photo', 'account', 'settings', 'display-settings', 'service-terms', 'app-version', 'patch-notes'].includes(screen) ? 'my'
    : ['basic', 'basic-fixed', 'basic-living', 'income', 'extra', 'categories', 'fixed-categories', 'transaction-categories', 'payment-methods', 'living-budget-settings', 'analysis'].includes(screen) ? 'monthly'
    : ['transactions', 'memos', 'fixed-pay'].includes(screen) ? 'daily' : screen
  const settings = <AppSettings key={`settings-${screen}`} inSidebar={desktop} disabled={pending || auth.busy} openGuide={() => guide?.openManual()} openCategories={() => go('categories')} openPaymentMethods={() => go('payment-methods')} openLivingBudget={() => go('living-budget-settings')} openFixed={() => go('basic-fixed')} />
  return <BackNavigation root={screen === 'home'} busy={pending || auth.busy} onHome={() => go('home')}><div className="prototype"><div className={`phone-frame signed-in-frame${desktop ? ' desktop-frame' : ''}`}>
    {desktop
      ? <DesktopNav screen={screen} section={recordEntry && recordOrigin === 'home' ? 'home' : navScreen} go={go} settings={settings} disabled={pending || auth.busy} />
      : !['my','account','settings','display-settings','service-terms','app-version','profile'].includes(screen) && settings}
    {auth.notice && <p className="session-note" role="status">{auth.notice}</p>}
    <div ref={transitionRef} className={`workspace-content ${ownNavigation ? '' : 'with-workspace-nav'}`}>{view}{!desktop && <BottomNav screen={navScreen} go={go} />}</div>
    <AppUpdateNotice busy={pending || auth.busy} allowed={!guide?.guideOpen} />
    {guide?.guideOpen && <DeferredGuideDialog modal onCancel={() => guide.closeGuide(false)} featureProps={{ paymentMode:!readiness.loading&&!readiness.error?readiness.data?.livingBudget.paymentMode:undefined, paymentLoading:readiness.loading, paymentError:readiness.error, onPaymentRetry:readiness.retry, onFinish:() => go('home') }}/>}
  </div></div></BackNavigation>
}

function AuthGate() {
  const auth = useAuth()
  if (auth.initializing) return <div className="prototype"><div className="phone-frame"><main className="auth-screen"><LoadingStatus className="auth-loading">로딩 중…</LoadingStatus></main></div></div>
  if (auth.bootstrapError) return <div className="prototype"><div className="phone-frame"><main className="auth-screen"><p role="alert">{auth.bootstrapError}</p><button className="primary-button" onClick={auth.retry}>다시 확인</button></main></div></div>
  if (!auth.profile) return <div className="prototype"><div className="phone-frame"><DeferredAuth key={auth.sessionKey} featureProps={{}} onCancel={auth.retry}/></div></div>
  return <DataProvider key={auth.sessionKey} refreshToken={auth.validationRevision}><OnboardingProvider userId={auth.profile.id}><PromotionVisibilityProvider><Screens /></PromotionVisibilityProvider></OnboardingProvider></DataProvider>
}
export default function App({ authApi }: { authApi?: AuthApi } = {}) {
  return <AppVersionProvider><InstallPromptProvider><AuthProvider api={authApi}><AuthGate /></AuthProvider></InstallPromptProvider></AppVersionProvider>
}
