import { selectChoice } from '../../test/selectChoice'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import MonthlyAnalysisScreen from './MonthlyAnalysisScreen'
const m='2026-12'
const summary={month:m,livingBudgetStartDate:m+'-01',income:1000,extra:100,fixedBudget:200,livingBudgetAmount:300,basicTotal:500,totalExpense:600,net:400}
const overview={month:m,budgetSummary:summary,paymentUsage:{transactionExpense:50,fixedPaid:70,total:120,rows:[{id:'1',name:'현금',amount:120}]}}
function setup(month=m,items:readonly {month:string;status:'ready'|'draft'}[]=[{month:m,status:'ready'},{month:'2026-11',status:'ready'}]){
 const api=createMockDataAccess(),changeMonth=vi.fn()
 vi.spyOn(api,'getAnalysisMonths').mockResolvedValue(items)
 vi.spyOn(api,'getMonthAnalysis').mockResolvedValue(overview)
 vi.spyOn(api,'getTransactionAnalysis').mockImplementation(async(month,direction,groupBy)=>({month,direction,groupBy,total:50,rows:[{id:null,name:groupBy==='category'?'미분류':'미지정',amount:50}]}))
 vi.spyOn(api,'getFixedAnalysis').mockImplementation(async(month,groupBy)=>({month,groupBy,budgetTotal:200,paidTotal:70,remainingTotal:130,rows:[{id:'1',name:'월세',amount:70,budget:groupBy==='budgetItem'?200:null,remaining:groupBy==='budgetItem'?130:null}]}))
 const view=render(<DataProvider implementation={api}><MonthlyAnalysisScreen month={month} changeMonth={changeMonth} go={vi.fn()}/></DataProvider>)
 return {api,changeMonth,view}
}
it('opens overview in the management month and changes only among created months',async()=>{
 const {api,changeMonth}=setup()
 expect(await screen.findByText('실제 결제수단 사용액')).toBeInTheDocument()
 expect(screen.getByRole('tab',{name:'월 현황'})).toHaveAttribute('aria-selected','true')
 expect(api.getMonthAnalysis).toHaveBeenCalledWith(m)
 selectChoice(screen.getByLabelText('분석 월'), '2026-11');expect(changeMonth).toHaveBeenCalledWith('2026-11')
 expect(screen.queryByRole('button',{name:'이전 생성 월'})).not.toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'다음 생성 월'})).not.toBeInTheDocument()
})
it('switches transaction direction/grouping and chart without refetching for chart changes',async()=>{
 const {api}=setup();await screen.findByText('실제 결제수단 사용액')
 fireEvent.click(screen.getByRole('tab',{name:'내역'}))
 await screen.findByText('미분류')
 expect(screen.getByRole('img',{name:'원형 차트'})).toBeInTheDocument()
 const before=vi.mocked(api.getTransactionAnalysis).mock.calls.length
 fireEvent.click(screen.getByRole('button',{name:'막대 차트로 전환'}))
 expect(screen.getByRole('img',{name:'막대 차트'})).toBeInTheDocument()
 expect(api.getTransactionAnalysis).toHaveBeenCalledTimes(before)
 fireEvent.click(screen.getByRole('button',{name:'입금'}))
 selectChoice(screen.getByLabelText('내역 분석 기준'), 'paymentMethod')
 await screen.findAllByText('미지정')
 expect(api.getTransactionAnalysis).toHaveBeenLastCalledWith(m,'income','paymentMethod')
 expect(screen.getByLabelText('내역 분석 기준')).toHaveTextContent('입금 방법별')
 fireEvent.click(screen.getByRole('tab',{name:'고정비'}));await screen.findByText('월세')
 expect(screen.getByText('고정비 잔액')).toBeInTheDocument()
})
it('shows draft/empty states without making detail or budget-preparation requests',async()=>{
 const {api,view}=setup('2026-10')
 await screen.findByText('선택한 월은 생성된 월 목록에 없어요.')
 expect(api.getMonthAnalysis).not.toHaveBeenCalled()
 view.unmount()
 setup(m,[])
 await screen.findByText('아직 생성된 월이 없어요.')
})
it('keeps late responses from overwriting a newer direction and offers retry',async()=>{
 const {api}=setup();await screen.findByText('실제 결제수단 사용액')
 let resolve!: (value:Awaited<ReturnType<typeof api.getTransactionAnalysis>>)=>void
 vi.mocked(api.getTransactionAnalysis).mockReturnValueOnce(new Promise(done=>{resolve=done}))
 fireEvent.click(screen.getByRole('tab',{name:'내역'}))
 await waitFor(()=>expect(api.getTransactionAnalysis).toHaveBeenCalled())
 fireEvent.click(screen.getByRole('button',{name:'입금'}));await screen.findByText('미분류')
 await act(async()=>resolve({month:m,direction:'expense',groupBy:'category',total:900,rows:[{id:'9',name:'늦은 지출',amount:900}]}))
 expect(screen.queryByText('늦은 지출')).not.toBeInTheDocument()
 vi.mocked(api.getTransactionAnalysis).mockRejectedValueOnce(new Error('분석 조회 실패'))
 selectChoice(screen.getByLabelText('내역 분석 기준'), 'paymentMethod')
 expect(await screen.findByRole('alert')).toHaveTextContent('분석 조회 실패')
 fireEvent.click(screen.getByRole('button',{name:'다시 불러오기'}));await screen.findAllByText('미지정')
})

it('shows unpaid items with no empty chart segments and blocks draft detail reads',async()=>{
 const {api,view}=setup();await screen.findByText('실제 결제수단 사용액')
 vi.mocked(api.getFixedAnalysis).mockResolvedValue({month:m,groupBy:'budgetItem',budgetTotal:200,paidTotal:0,remainingTotal:200,rows:[{id:'1',name:'미지급 항목',amount:0,budget:200,remaining:200}]})
 fireEvent.click(screen.getByRole('tab',{name:'고정비'}))
 expect(await screen.findByText('미지급 항목')).toBeInTheDocument()
 expect(screen.getByText('표시할 사용 금액이 없어요.')).toBeInTheDocument()
 expect(screen.queryByRole('img')).not.toBeInTheDocument()
 view.unmount()
 const draft=setup(m,[{month:m,status:'draft'}])
 expect(await screen.findByText('이 월의 예산 설정을 먼저 완료해 주세요.')).toBeInTheDocument()
 expect(api.getFixedAnalysis).toHaveBeenCalledTimes(1)
 expect(draft.api.getMonthAnalysis).not.toHaveBeenCalled()
 expect(draft.api.getFixedAnalysis).not.toHaveBeenCalled()
})

it('labels the income pie distinctly while keeping expense and fixed payment wording',async()=>{
 setup();await screen.findByText('실제 결제수단 사용액')
 fireEvent.click(screen.getByRole('tab',{name:'내역'}))
 expect(await screen.findByText('사용 금액')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'입금'}))
 expect(await screen.findByText('입금 금액')).toBeInTheDocument()
 expect(screen.queryByText('사용 금액')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'지출'}))
 expect(await screen.findByText('사용 금액')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('tab',{name:'고정비'}))
 expect(await screen.findByText('사용 금액')).toBeInTheDocument()
})
