import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {ApiError} from '../api/httpClient'
import {DataProvider,useDataAccess} from './DataProvider'
import {useBudgetQuery} from './useDataQuery'
import {createMockDataAccess} from './mock/createMockDataAccess'
import {useUnsavedChanges} from '../navigation/BackNavigation'
import {budget as sampleBudget} from '../test/financeFixtures'
import type {BudgetSummary} from './MoneySheetDataAccess'
const budget=(month:string):BudgetSummary=>({...sampleBudget(month),livingBudget:{paymentMode:'threeInstallments',weekday:11000,saturday:11000,sunday:11000}})

function Probe({dirty=false}:{dirty?:boolean}){
 useUnsavedChanges(dirty)
 const query=useBudgetQuery('2026-12'),{mutate}=useDataAccess()
 return <><output>{query.loading?'loading':query.errorCode??query.data?.livingBudget.weekday}</output><button onClick={()=>void mutate(api=>api.updateLivingBudget('2026-12',{paymentMode:'monthStart',weekday:12000,saturday:12000,sunday:12000})).catch(()=>{})}>save</button></>
}
it('refreshes a shared budget after revalidation and ignores a stale in-flight response',async()=>{
 const api=createMockDataAccess();let finish!:(value:ReturnType<typeof budget>)=>void
 vi.spyOn(api,'getBudget').mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve})).mockResolvedValue({...budget('2026-12'),livingBudget:{paymentMode:'monthStart',weekday:15000,saturday:15000,sunday:15000}})
 const tree=(token:number)=><DataProvider implementation={api} refreshToken={token}><Probe/></DataProvider>
 const view=render(tree(0));await waitFor(()=>expect(api.getBudget).toHaveBeenCalledTimes(1))
 view.rerender(tree(1));await screen.findByText('15000')
 await act(async()=>finish(budget('2026-12')))
 expect(screen.getByText('15000')).toBeInTheDocument()
})
it('coalesces refreshes until the last unsaved editor is released',async()=>{
 const api=createMockDataAccess();vi.spyOn(api,'getBudget').mockResolvedValue(budget('2026-12'))
 const tree=(token:number,dirty:boolean)=><DataProvider implementation={api} refreshToken={token}><Probe dirty={dirty}/></DataProvider>
 const view=render(tree(0,true));await screen.findByText('11000')
 view.rerender(tree(1,true));view.rerender(tree(2,true))
 await act(async()=>{})
 expect(api.getBudget).toHaveBeenCalledTimes(1)
 vi.mocked(api.getBudget).mockResolvedValue({...budget('2026-12'),livingBudget:{paymentMode:'monthStart',weekday:15000,saturday:15000,sunday:15000}})
 view.rerender(tree(2,false));await screen.findByText('15000')
 expect(api.getBudget).toHaveBeenCalledTimes(2)
})
it.each([true,false])('defers external refresh while saving and flushes after completion, success=%s',async success=>{
 const api=createMockDataAccess();vi.spyOn(api,'getBudget').mockResolvedValue(budget('2026-12'))
 let finish!:()=>void
 vi.spyOn(api,'updateLivingBudget').mockImplementation(()=>new Promise((resolve,reject)=>{finish=()=>success?resolve(budget('2026-12')):reject(new Error('failed'))}))
 const tree=(token:number)=><DataProvider implementation={api} refreshToken={token}><Probe/></DataProvider>
 const view=render(tree(0));await screen.findByText('11000')
 fireEvent.click(screen.getByRole('button',{name:'save'}));view.rerender(tree(1));await act(async()=>{})
 expect(api.getBudget).toHaveBeenCalledTimes(1)
 await act(async()=>finish())
 await waitFor(()=>expect(api.getBudget).toHaveBeenCalledTimes(2))
})

it('drops ready budget cache after restoration removes that month and recovers on the next revalidation',async()=>{
 const api=createMockDataAccess();vi.spyOn(api,'getBudget').mockResolvedValueOnce(budget('2026-12')).mockRejectedValueOnce(new ApiError(409,'BUDGET_NOT_READY','prepare')).mockResolvedValue(budget('2026-12'))
 const tree=(token:number)=><DataProvider implementation={api} refreshToken={token}><Probe/></DataProvider>
 const view=render(tree(0));await screen.findByText('11000')
 view.rerender(tree(1));await screen.findByText('BUDGET_NOT_READY')
 view.rerender(tree(2));await screen.findByText('11000')
 expect(api.getBudget).toHaveBeenCalledTimes(3)
})
