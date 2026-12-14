import { openStart, backToFixed, finishSetup } from '../../test/budgetSetupFlow'
import { fireEvent,render,screen,waitFor } from '@testing-library/react'
import { it,expect,vi } from 'vitest'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import { currentMonth,localDateValue } from '../../utils/date'
import BudgetSetupScreen from './BudgetSetupScreen'
function start(editable=true){
 const api=createMockDataAccess(),month=currentMonth(),date=month+'-01'
 api.prepareBudget=vi.fn().mockResolvedValue({month,status:'draft',copiedFromMonth:null,items:[],livingBudgetStartDate:date,livingBudgetStartDateEditable:editable,livingBudget:{paymentMode:'threeInstallments',weekday:11000,saturday:11000,sunday:11000}})
 api.setupBudget=vi.fn().mockRejectedValue(new Error('저장 실패'))
 render(<DataProvider implementation={api}><BudgetSetupScreen month={month} onDone={vi.fn()} onCancel={vi.fn()}/></DataProvider>);return {api,month,date}
}
it('preserves selected start through previous navigation and failed save',async()=>{
 const {api,month,date}=start();fireEvent.click(await screen.findByRole('button',{name:'다음'}))
 openStart()
 const chosen=localDateValue(new Date());expect(screen.getByLabelText('생활 예산 시작일')).toHaveValue(date)
 fireEvent.change(screen.getByLabelText('생활 예산 시작일'),{target:{value:chosen}})
 backToFixed();fireEvent.click(screen.getByRole('button',{name:'다음'}))
 openStart()
 expect(screen.getByLabelText('생활 예산 시작일')).toHaveValue(chosen)
 finishSetup();expect(await screen.findByRole('alert')).toHaveTextContent('저장 실패')
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(screen.getByLabelText('생활 예산 시작일')).toHaveValue(chosen)
 expect(api.setupBudget).toHaveBeenCalledWith(month,expect.objectContaining({livingBudgetStartDate:chosen,items:[]}))
})
it('keeps a server-fixed start read only and sends that date',async()=>{
 const {api,month,date}=start(false);fireEvent.click(await screen.findByRole('button',{name:'다음'}))
 openStart()
 expect(screen.getByLabelText('생활 예산 시작일')).toBeDisabled();finishSetup()
 await waitFor(()=>expect(api.setupBudget).toHaveBeenCalledWith(month,expect.objectContaining({livingBudgetStartDate:date})))
})
it('rejects an out-of-month date without submitting',async()=>{
 const {api}=start();fireEvent.click(await screen.findByRole('button',{name:'다음'}))
 openStart()
 fireEvent.change(screen.getByLabelText('생활 예산 시작일'),{target:{value:'2999-12-01'}});finishSetup()
 expect(await screen.findByRole('alert')).toHaveTextContent('생활 예산 시작일');expect(api.setupBudget).not.toHaveBeenCalled()
})

it('marks only the first installment as a deposit to make today without saving yet',async()=>{
 const {api}=start();fireEvent.click(await screen.findByRole('button',{name:'다음'}))
 openStart()
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.getByRole('main',{name:'예산 입금 일정'})).toBeInTheDocument()
 expect(screen.getAllByText('오늘 입금')).toHaveLength(1)
 expect(screen.getByText('오늘 입금').closest('li')).toBe(screen.getAllByRole('listitem')[0])
 expect(api.setupBudget).not.toHaveBeenCalled()
})
