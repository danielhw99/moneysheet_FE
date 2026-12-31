import { openDaily, openPayment, openStart, backToDaily, backToFixed, finishSetup } from '../../test/budgetSetupFlow'
import { mockDialog } from '../../test/mockDialog'
import type { BudgetPreparation } from '../../data/budgetApi'
import { OnboardingProvider, useOnboarding } from '../onboarding/OnboardingProvider'
import { StrictMode } from 'react'
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import type { MoneySheetDataAccess } from '../../data/MoneySheetDataAccess'
import type { Category } from '../../data/models'
import { currentMonth } from '../../utils/date'
import BudgetSetupScreen from './BudgetSetupScreen'

describe('budget preparation', () => {
  it('automatically prepares and keeps livingBudget input when setup fails', async () => {
    const api = createMockDataAccess()
    api.prepareBudget = vi.fn().mockResolvedValue({ month: currentMonth(), status: 'draft',livingBudgetStartDateEditable:true, copiedFromMonth: null, items: [], livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: null, saturday: null, sunday: null } })
    api.setupBudget = vi.fn().mockRejectedValue(new Error('저장 실패'))
    render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()} /></DataProvider>)
    expect(screen.queryByRole('button', { name: '예산 초안 불러오기' })).not.toBeInTheDocument()
    await screen.findByRole('button', { name: '다음' })
    fireEvent.click(screen.getByRole('button', { name: '다음' }))
    openDaily()

    for (const label of ['월 ~ 금 하루 예산', '토요일 하루 예산', '일요일 하루 예산']) fireEvent.change(screen.getByLabelText(label), { target: { value: '11000' } })
    finishSetup()
    expect(await screen.findByRole('alert')).toHaveTextContent('저장 실패')
    backToDaily()
    expect(screen.getByLabelText('월 ~ 금 하루 예산')).toHaveValue('11,000')
    expect(api.setupBudget).toHaveBeenCalledWith(currentMonth(), { items: [], livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: 11000, saturday: 11000, sunday: 11000 } })
  })
  it('saves required livingBudget with no fixed items', async () => {
    const api=createMockDataAccess(),done=vi.fn()
    api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:null,items:[],livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}})
    api.setupBudget=vi.fn().mockResolvedValue({})
    render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={done} onCancel={vi.fn()}/></DataProvider>)
    fireEvent.click(await screen.findByRole('button',{name:'다음'}))
    openDaily()
    for(const name of ['월 ~ 금 하루 예산','토요일 하루 예산','일요일 하루 예산']) fireEvent.change(screen.getByLabelText(name),{target:{value:'11000'}})
    expect(screen.getByLabelText('월 ~ 금 하루 예산')).toBeRequired()
    finishSetup()
    await waitFor(()=>expect(done).toHaveBeenCalledWith(true))
    expect(api.setupBudget).toHaveBeenCalledWith(currentMonth(),{items:[],livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget:{paymentMode:'threeInstallments',weekday:11000,saturday:11000,sunday:11000}})
  })
  it('shows the initial category lookup and keeps loaded choices during refresh', async () => {
    const api = createMockDataAccess()
    const category: Readonly<Category> = { id: '9', name: 'Housing', scope: 'fixedBudget' }
    let resolveInitial!: (value: Awaited<ReturnType<MoneySheetDataAccess['getCategories']>>) => void
    let resolveRefresh!: (value: Awaited<ReturnType<MoneySheetDataAccess['getCategories']>>) => void
    api.prepareBudget = vi.fn().mockResolvedValue({
      month: currentMonth(), status: 'draft',livingBudgetStartDateEditable:true, copiedFromMonth: null,
      items: [{ id: null, name: 'Rent', categoryId: null, amount: 100 }],
      livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: 11000, saturday: 11000, sunday: 11000 },
    })
    api.getCategories = vi.fn<MoneySheetDataAccess['getCategories']>()
      .mockImplementationOnce(() => new Promise(resolve => { resolveInitial = resolve }))
      .mockImplementationOnce(() => new Promise(resolve => { resolveRefresh = resolve }))
    const view = render(<DataProvider implementation={api} refreshToken={0}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()} /></DataProvider>)

    await screen.findByRole('button', { name: '다음' })
    await waitFor(() => {
      expect(api.getCategories).toHaveBeenCalledOnce()
      expect(screen.getByRole('combobox', {name:/^카테고리/})).toHaveAttribute('aria-busy','true')
    })
    expect(screen.getByRole('combobox', {name:/^카테고리/})).toBeDisabled()
    expect(screen.getByRole('combobox',{name:/^카테고리/})).toHaveTextContent('카테고리 불러오는 중…')
    await act(async () => { resolveInitial([category]) })
    fireEvent.click(screen.getByRole('combobox',{name:/^카테고리/}));expect(screen.getByRole('option',{name:'Housing'})).toBeInTheDocument();fireEvent.click(screen.getByRole('option',{name:'Housing'}))

    view.rerender(<DataProvider implementation={api} refreshToken={1}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()} /></DataProvider>)
    await waitFor(() => expect(api.getCategories).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('combobox', {name:/^카테고리/})).toHaveAttribute('aria-busy','true')
    expect(screen.getByRole('combobox', {name:/^카테고리/})).toBeDisabled()
    expect(screen.getByRole('combobox',{name:/^카테고리/})).toHaveTextContent('Housing')
    await act(async () => { resolveRefresh([category]) })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
  it.each(['2000-01', '2999-01'])('does not write read-only budget %s', async month => {
    const api = createMockDataAccess(); api.prepareBudget = vi.fn()
    render(<DataProvider implementation={api}><BudgetSetupScreen month={month} onDone={vi.fn()} onCancel={vi.fn()} /></DataProvider>)
    expect(await screen.findByRole('alert')).toHaveTextContent('현재 월만')
    await waitFor(() => expect(api.prepareBudget).not.toHaveBeenCalled())
  })
  it('prepares once under StrictMode and only retries after an explicit retry', async () => {
    const api = createMockDataAccess()
    api.prepareBudget = vi.fn().mockRejectedValueOnce(new Error('연결 실패')).mockResolvedValue({ month: currentMonth(), status: 'draft',livingBudgetStartDateEditable:true, copiedFromMonth: null, items: [], livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: null, saturday: null, sunday: null } })
    render(<StrictMode><DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()} /></DataProvider></StrictMode>)
    expect(await screen.findByRole('alert')).toHaveTextContent('연결 실패')
    expect(api.prepareBudget).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: '다시 불러오기' }))
    await screen.findByRole('button', { name: '다음' })
    expect(api.prepareBudget).toHaveBeenCalledTimes(2)
  })
  it('preserves copied item IDs and does not finalize a prepared draft', async () => {
    const api = createMockDataAccess()
    api.prepareBudget = vi.fn().mockResolvedValue({ month: currentMonth(), status: 'draft',livingBudgetStartDateEditable:true, copiedFromMonth: '2026-10', items: [{ id: '51', name: '월세', categoryId: 'housing', amount: 100 }], livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: 1, saturday: 2, sunday: 3 } })
    api.setupBudget = vi.fn().mockResolvedValue({})
    render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()} /></DataProvider>)
    expect(await screen.findByLabelText('항목명')).toHaveValue('월세')
    expect(api.setupBudget).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '다음' }))
    openDaily()
    finishSetup()
    await waitFor(() => expect(api.setupBudget).toHaveBeenCalledWith(currentMonth(), expect.objectContaining({ items: [{ id: '51', name: '월세', categoryId: 'housing', amount: 100 }] })))
  })
  it('returns to the saved budget when prepare observes READY', async () => {
    const api = createMockDataAccess(); api.prepareBudget = vi.fn().mockResolvedValue({ status: 'ready',livingBudgetStartDateEditable:false })
    const done = vi.fn()
    render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={done} onCancel={vi.fn()} /></DataProvider>)
    await waitFor(() => expect(done).toHaveBeenCalledWith(false))
    expect(screen.queryByLabelText('월 ~ 금 하루 예산')).not.toBeInTheDocument()
  })

  it('moving between detailed pages never finalizes the budget or loses livingBudget input', async () => {
    localStorage.clear()
    const api = createMockDataAccess()
    api.prepareBudget = vi.fn().mockResolvedValue({ month: currentMonth(), status: 'draft',livingBudgetStartDateEditable:true, copiedFromMonth: null, items: [], livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: null, saturday: null, sunday: null } })
    api.setupBudget = vi.fn().mockRejectedValue(new Error('실패'))
    const done = vi.fn()
    function State() { return <output data-testid="tutorial-state">{useOnboarding()?.stage}</output> }
    render(<OnboardingProvider userId="setup-test"><State /><DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={done} onCancel={vi.fn()} /></DataProvider></OnboardingProvider>)
    await screen.findByRole('button', { name: '예산 상세 설정' })
    expect(screen.getByRole('button', { name: '빠른 시작' })).toBeEnabled()
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(screen.queryByText('당신의 모든 지출을 놓치고 싶지 않으신가요?')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(api.setupBudget).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '빠른 시작' }))
    const amount = screen.getByRole('textbox', { name: '월 예산을 적어주세요' })
    fireEvent.change(amount, { target: { value: '300000' } })
    expect(amount).toHaveValue('300,000')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(api.setupBudget).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: '시작하기로 돌아가기' }))
    fireEvent.click(screen.getByRole('button', { name: '빠른 시작' }))
    expect(screen.getByRole('textbox', { name: '월 예산을 적어주세요' })).toHaveValue('300,000')
    fireEvent.click(screen.getByRole('button', { name: '시작하기로 돌아가기' }))
    fireEvent.click(screen.getByRole('button', { name: '예산 상세 설정' }))
    expect(screen.getByRole('heading',{name:/매월 일정하게 나가는/})).toHaveFocus()
    expect(screen.queryByRole('complementary', { name: '첫 예산 설정 안내' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '다음' }))
    openDaily()

    for (const label of ['월 ~ 금 하루 예산', '토요일 하루 예산', '일요일 하루 예산']) fireEvent.change(screen.getByLabelText(label), { target: { value: '11000' } })
    backToFixed()
    fireEvent.click(screen.getByRole('button', { name: '다음' }))
    openDaily()
    expect(screen.getByTestId('tutorial-state')).toHaveTextContent('setup')
    expect(api.setupBudget).not.toHaveBeenCalled(); expect(done).not.toHaveBeenCalled()
    finishSetup()
    expect(await screen.findByRole('alert')).toHaveTextContent('실패')
    backToDaily()
    expect(screen.getByLabelText('월 ~ 금 하루 예산')).toHaveValue('11,000')
    expect(done).not.toHaveBeenCalled()
    localStorage.clear()
  })

  it('rejects missing target and zero daily amounts without calling setup', async () => {
    const api = createMockDataAccess()
    api.prepareBudget = vi.fn().mockResolvedValue({ month: currentMonth(), status: 'draft', livingBudgetStartDateEditable:true, copiedFromMonth:null, items:[], livingBudgetStartDate:currentMonth()+'-01', livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null} })
    api.setupBudget = vi.fn()
    render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()}/></DataProvider>)
    fireEvent.click(await screen.findByRole('button',{name:'다음'}))
    fireEvent.click(screen.getByRole('button',{name:'다음'}))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    openDaily()
    for(const name of ['월 ~ 금 하루 예산','토요일 하루 예산','일요일 하루 예산']) fireEvent.change(screen.getByLabelText(name),{target:{value:'0'}})
    expect(screen.getByRole('button',{name:'다음'})).toBeDisabled()
    expect(api.setupBudget).not.toHaveBeenCalled()
  })
  it('ignores a delayed ready response after leaving the setup screen', async () => {
    const api = createMockDataAccess()
    let resolve!: (value: BudgetPreparation) => void
    api.prepareBudget = vi.fn(() => new Promise<BudgetPreparation>(done => { resolve = done }))
    const done = vi.fn()
    const rendered = render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={done} onCancel={vi.fn()} /></DataProvider>)
    await waitFor(() => expect(api.prepareBudget).toHaveBeenCalledOnce())
    rendered.unmount()
    await act(async () => { resolve({ month: currentMonth(), status: 'ready',livingBudgetStartDateEditable:false, copiedFromMonth: null, items: [], livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: 1, saturday: 1, sunday: 1 } }) })
    expect(done).not.toHaveBeenCalled()
  })

  it('announces saving and prevents duplicate submits until a delayed save fails', async () => {
    const api = createMockDataAccess()
    api.prepareBudget = vi.fn().mockResolvedValue({ month: currentMonth(), status: 'draft',livingBudgetStartDateEditable:true, copiedFromMonth: null, items: [], livingBudgetStartDate:new Date().toLocaleDateString('sv-SE').slice(0,7)+'-01',livingBudget: { paymentMode: 'threeInstallments', weekday: 11000, saturday: 11000, sunday: 11000 } })
    let reject!: (error: Error) => void
    api.setupBudget = vi.fn(() => new Promise<Awaited<ReturnType<typeof api.setupBudget>>>((_resolve, fail) => { reject = fail }))
    render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()} /></DataProvider>)
    fireEvent.click(await screen.findByRole('button', { name: '다음' }))
    openDaily()
    finishSetup()
    const saving = await screen.findByRole('button', { name: '저장 중…' })
    expect(saving).toBeDisabled(); expect(saving).toHaveAttribute('aria-busy', 'true')
    fireEvent.click(saving)
    expect(api.setupBudget).toHaveBeenCalledOnce()
    await act(async () => { reject(new Error('저장 실패')) })
    expect(await screen.findByRole('alert')).toHaveTextContent('저장 실패')
    expect(screen.getByRole('button', { name: '완료' })).toBeEnabled()
    backToDaily()
    expect(screen.getByLabelText('월 ~ 금 하루 예산')).toHaveValue('11000')
  })

})

it('confirms a fixed item locally and requires confirmation again after changes',async()=>{
 const api=createMockDataAccess()
 api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',copiedFromMonth:null,items:[],livingBudgetStartDate:currentMonth()+'-01',livingBudgetStartDateEditable:true,livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}})
 const setup=vi.spyOn(api,'setupBudget')
 render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()}/></DataProvider>)
 fireEvent.click(await screen.findByRole('button',{name:/고정비 추가/}))
 const save=screen.getByRole('button',{name:'항목 저장'})
 fireEvent.click(save);expect(await screen.findByRole('alert')).toBeInTheDocument();expect(save).toBeEnabled()
 fireEvent.change(screen.getByLabelText('항목명'),{target:{value:'통신비'}})
 fireEvent.change(screen.getByLabelText('예산 금액'),{target:{value:'10000'}})
 fireEvent.click(save);expect(screen.queryByLabelText('항목명')).not.toBeInTheDocument();expect(screen.getByText('10,000\uc6d0')).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'항목 수정'}));expect(setup).not.toHaveBeenCalled()
 fireEvent.change(screen.getByLabelText('예산 금액'),{target:{value:'20000'}});expect(screen.getByRole('button',{name:'항목 저장'})).toBeEnabled()
})

it('keeps start-date input accessible without removed help and displays a missing category',async()=>{
 const api=createMockDataAccess()
 api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',copiedFromMonth:null,items:[{id:'91',name:'통신비',amount:10000,categoryId:'999'}],livingBudgetStartDate:currentMonth()+'-01',livingBudgetStartDateEditable:true,livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}})
 api.getCategories=vi.fn().mockResolvedValue([])
 render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()}/></DataProvider>)
 fireEvent.click(await screen.findByRole('button',{name:'항목 저장'}))
 expect(await screen.findByText('카테고리 확인 불가')).toBeInTheDocument()
 expect(screen.queryByText('카테고리 확인 중…')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
    openDaily()
 openStart(); const input=screen.getByLabelText('생활 예산 시작일');expect(input).not.toHaveAttribute('aria-describedby');expect(document.getElementById('living-budget-start-help')).not.toBeInTheDocument()
})

mockDialog()

it('saves only confirmed quick-start livingBudget, preserves edits after failure and retries',async()=>{
 const api=createMockDataAccess(),done=vi.fn()
 api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',copiedFromMonth:null,items:[],livingBudgetStartDate:currentMonth()+'-01',livingBudgetStartDateEditable:true,livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}})
 api.setupBudget=vi.fn().mockRejectedValueOnce(new Error('저장 실패')).mockResolvedValue({})
 render(<OnboardingProvider userId="quick-save-test"><DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={done} onCancel={vi.fn()}/></DataProvider></OnboardingProvider>)
 fireEvent.click(await screen.findByRole('button',{name:'빠른 시작'}))
 fireEvent.change(screen.getByRole('textbox',{name:'월 예산을 적어주세요'}),{target:{value:'300000'}})
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(api.setupBudget).not.toHaveBeenCalled()
 for(const name of ['월 ~ 금 하루 예산','토요일 하루 예산','일요일 하루 예산']) fireEvent.change(screen.getByRole('textbox',{name}),{target:{value:'10000'}})
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(api.setupBudget).not.toHaveBeenCalled()
 expect(screen.getByRole('main',{name:'예산 이동 안내'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'완료'}))
 expect(await screen.findByRole('alert')).toHaveTextContent('저장 실패')
 expect(done).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'예산 편성으로 돌아가기'}))
 expect(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'})).toHaveValue('10,000')
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 fireEvent.click(screen.getByRole('button',{name:'완료'}))
 await waitFor(()=>expect(done).toHaveBeenCalledWith(true))
 expect(api.setupBudget).toHaveBeenCalledTimes(2)
 expect(api.setupBudget).toHaveBeenLastCalledWith(currentMonth(),{items:[],livingBudgetStartDate:currentMonth()+'-01',livingBudget:{paymentMode:'monthStart',weekday:10000,saturday:10000,sunday:10000}})
})

it('uses the next month calendar for the notice when the selected start date reduces the first budget',async()=>{
 vi.useFakeTimers({toFake:['Date']})
 vi.setSystemTime(new Date('2026-12-14T12:00:00'))
 try {
 const api=createMockDataAccess()
 api.prepareBudget=vi.fn().mockResolvedValue({month:'2026-12',status:'draft',copiedFromMonth:null,items:[],livingBudgetStartDate:'2026-12-01',livingBudgetStartDateEditable:true,livingBudget:{paymentMode:'threeInstallments',weekday:10000,saturday:10000,sunday:10000}})
 render(<DataProvider implementation={api}><BudgetSetupScreen month="2026-12" onDone={vi.fn()} onCancel={vi.fn()}/></DataProvider>)
 fireEvent.click(await screen.findByRole('button',{name:'다음'}))
 openDaily()
 for(const [name,value] of [['월 ~ 금 하루 예산','10000'],['토요일 하루 예산','20000'],['일요일 하루 예산','30000']])fireEvent.change(screen.getByLabelText(name),{target:{value}})
 openStart()
 expect(screen.queryByText(/다음달 부터는/)).not.toBeInTheDocument()
 fireEvent.change(screen.getByLabelText('생활 예산 시작일'),{target:{value:'2026-12-14'}})
 expect(screen.getByRole('region',{name:'생활 예산 예상 금액'})).toHaveTextContent('240,000원')
 expect(screen.getByText('다음달 부터는 460,000원만큼 책정됩니다.')).toBeVisible()
 fireEvent.change(screen.getByLabelText('생활 예산 시작일'),{target:{value:'2026-12-01'}})
 expect(screen.queryByText(/다음달 부터는/)).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.queryByRole('checkbox',{name:'입금 날짜에 알림을 드려도 괜찮을까요?'})).not.toBeInTheDocument()
 expect(screen.queryByText('알림 기능은 준비 중이에요.')).not.toBeInTheDocument()
 expect(screen.getByRole('button',{name:'완료'})).toBeEnabled()

 } finally { vi.useRealTimers() }
})

it('identifies each fixed budget clear button and clears only its own row',async()=>{
 const api=createMockDataAccess()
 api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:null,items:[{id:null,name:'월세',categoryId:null,amount:100000},{id:null,name:'통신비',categoryId:null,amount:30000}],livingBudgetStartDate:currentMonth()+'-01',livingBudget:{paymentMode:'monthStart',weekday:11000,saturday:11000,sunday:11000}})
 render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={vi.fn()}/></DataProvider>)
 fireEvent.click(await screen.findByRole('button',{name:'고정비 1번 항목명 지우기'}))
 expect(screen.getAllByLabelText('항목명').map(input=>(input as HTMLInputElement).value)).toEqual(['','통신비'])
 fireEvent.click(screen.getByRole('button',{name:'고정비 2번 예산 금액 지우기'}))
 expect(screen.getAllByLabelText('예산 금액').map(input=>(input as HTMLInputElement).value)).toEqual(['100000',''])
 expect(screen.getByRole('button',{name:'고정비 1번 예산 금액 지우기'})).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'고정비 2번 항목명 지우기'})).toBeInTheDocument()
})
