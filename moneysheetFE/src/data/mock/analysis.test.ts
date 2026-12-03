import { expect, it } from 'vitest'
import { createMockDataAccess } from './createMockDataAccess'
it('lists only already prepared mock months and never creates a budget on analysis reads',async()=>{
 const api=createMockDataAccess({today:()=> '2026-12-04'})
 expect(await api.getAnalysisMonths()).toEqual([])
 await expect(api.getMonthAnalysis('2026-11')).rejects.toMatchObject({code:'BUDGET_NOT_READY'})
 expect(await api.getAnalysisMonths()).toEqual([])
 await api.getBudget('2026-12')
 expect(await api.getAnalysisMonths()).toEqual([{month:'2026-12',status:'ready'}])
 const actual=await api.getMonthAnalysis('2026-12')
 expect(actual.paymentUsage.total).toBe(actual.paymentUsage.transactionExpense+actual.paymentUsage.fixedPaid)
 const byCategory=await api.getTransactionAnalysis('2026-12','expense','category')
 const byMethod=await api.getTransactionAnalysis('2026-12','expense','paymentMethod')
 expect(byCategory.total).toBe(byMethod.total)
 const fixed=await api.getFixedAnalysis('2026-12','budgetItem')
 expect(fixed.rows.length).toBeGreaterThan(0)
 expect(fixed.paidTotal+fixed.remainingTotal).toBe(fixed.budgetTotal)
})
