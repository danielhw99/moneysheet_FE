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
 for(const [amount,categoryId,paymentMethodId] of [[12000,'livingBudget','1'],[3000,'livingBudget','2'],[5000,'living','2']] as const) {
  await api.createRecord({kind:'transactions',managementMonth:'2026-12',input:{date:'2026-12-03',time:'12:30',title:'분석 검증',amount,direction:'expense',categoryId,paymentMethodId,completedOn:null}})
 }
 const byCategory=await api.getTransactionAnalysis('2026-12','expense','category')
 const byMethod=await api.getTransactionAnalysis('2026-12','expense','paymentMethod')
 expect(byCategory.total).toBe(20000)
 expect(byMethod.total).toBe(20000)
 expect(byCategory.rows).toEqual([{id:'livingBudget',name:'식비',amount:15000},{id:'living',name:'생활',amount:5000}])
 expect(byMethod.rows).toEqual([{id:'1',name:'신용카드',amount:12000},{id:'2',name:'체크카드',amount:8000}])
 const fixed=await api.getFixedAnalysis('2026-12','budgetItem')
 expect(fixed.rows.length).toBeGreaterThan(0)
 expect(fixed.paidTotal+fixed.remainingTotal).toBe(fixed.budgetTotal)
})
