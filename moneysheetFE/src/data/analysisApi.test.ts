import { expect, it, vi } from 'vitest'
import { createHttpClient } from '../api/httpClient'
import { createAnalysisApi } from './analysisApi'
const month='2026-12'
const summary={month,livingBudgetStartDate:month+'-01',income:1000,extra:100,fixedBudget:200,livingBudgetAmount:300,basicTotal:500,totalExpense:600,net:400}
const setup=(value:unknown)=>{const fetcher=vi.fn(async()=>new Response(JSON.stringify(value)));return {api:createAnalysisApi(createHttpClient({fetcher})),fetcher}}
it('reads owned months and uses the exact analysis URLs and filters',async()=>{
 const months=setup({items:[{month,status:'ready'},{month:'2026-11',status:'draft'}]})
 expect(await months.api.getAnalysisMonths()).toHaveLength(2)
 expect(months.fetcher).toHaveBeenCalledWith('/api/v2/analysis/months',expect.anything())
 const query=setup({month,direction:'income',groupBy:'paymentMethod',total:80,rows:[{id:null,name:'미지정',amount:80}]})
 expect((await query.api.getTransactionAnalysis(month,'income','paymentMethod')).total).toBe(80)
 expect(query.fetcher).toHaveBeenCalledWith('/api/v2/months/2026-12/analysis/transactions?direction=income&groupBy=paymentMethod',expect.anything())
})
it('keeps budget summary separate from actual payment usage and retains nullable fields',async()=>{
 const data={month,budgetSummary:summary,paymentUsage:{transactionExpense:50,fixedPaid:70,total:120,rows:[{id:'8',name:'현금',amount:120}]}}
 expect(await setup(data).api.getMonthAnalysis(month)).toEqual(data)
 const fixed={month,groupBy:'paymentMethod',budgetTotal:200,paidTotal:70,remainingTotal:130,rows:[{id:null,name:'미지정',amount:70,budget:null,remaining:null}]}
 expect(await setup(fixed).api.getFixedAnalysis(month,'paymentMethod')).toEqual(fixed)
})
it('rejects mismatched month, direction, unsafe totals, duplicates and invented method budgets',async()=>{
 const data={month,direction:'expense',groupBy:'category',total:50,rows:[{id:null,name:'미분류',amount:50}]}
 for(const bad of [{...data,month:'2026-11'},{...data,direction:'income'},{...data,total:51},{...data,total:Number.MAX_SAFE_INTEGER+1},{...data,total:100,rows:[data.rows[0],data.rows[0]]}])
  await expect(setup(bad).api.getTransactionAnalysis(month,'expense','category')).rejects.toMatchObject({code:'PROTOCOL'})
 const fixed={month,groupBy:'paymentMethod',budgetTotal:200,paidTotal:70,remainingTotal:130,rows:[{id:'8',name:'현금',amount:70,budget:200,remaining:130}]}
 await expect(setup(fixed).api.getFixedAnalysis(month,'paymentMethod')).rejects.toMatchObject({code:'PROTOCOL'})
 await expect(setup({items:[{month:'2026-13',status:'ready'}]}).api.getAnalysisMonths()).rejects.toMatchObject({code:'PROTOCOL'})
})
