import { expect, it } from 'vitest'
import { livingBudgetStartPreview } from './livingBudgetStartPreview'
const livingBudget={weekday:'100',saturday:'100',sunday:'100'}
it.each([
 ['01', [['01',1000],['11',1000],['21',1100]]],
 ['10', [['10',100],['11',1000],['21',1100]]],
 ['11', [['11',1000],['21',1100]]],
 ['14', [['14',700],['21',1100]]],
 ['20', [['20',100],['21',1100]]],
 ['21', [['21',1100]]],
 ['31', [['31',100]]],
] as const)('plans actual first-day deposit and remaining rounds from December %s',(day,expected)=>{
 const preview=livingBudgetStartPreview('2026-12','2026-12-'+day,livingBudget,'threeInstallments')!
 expect(preview.payments).toEqual(expected.map(([day,amount])=>({date:'2026-12-'+day,amount})))
 expect(preview.payments.reduce((sum,payment)=>sum+payment.amount,0)).toBe(preview.total)
})
it('uses the leap-month end and rejects invalid dates',()=>{
 expect(livingBudgetStartPreview('2028-02','2028-02-21',livingBudget,'threeInstallments')?.payments).toEqual([{date:'2028-02-21',amount:900}])
 expect(livingBudgetStartPreview('2026-12','2026-11-30',livingBudget,'threeInstallments')).toBeNull()
 expect(livingBudgetStartPreview('2026-12','2026-12-01',livingBudget,'monthStart')?.payments).toEqual([{date:'2026-12-01',amount:3100}])
})

it.each([
 ['2024-02','29',100],
 ['2026-02','28',200],
 ['2026-11','30',100],
 ['2026-12','31',100],
] as const)('allocates the last day of %s once and preserves weekday rates',(month,last,amount)=>{
 const rates={weekday:'100',saturday:'200',sunday:'300'}
 const date=month+'-'+last
 expect(livingBudgetStartPreview(month,date,rates,'threeInstallments')).toEqual({first:amount,total:amount,payments:[{date,amount}]})
 const split=livingBudgetStartPreview(month,month+'-01',rates,'threeInstallments')!
 expect(split.payments.map(p=>p.date)).toEqual(['01','11','21'].map(day=>month+'-'+day))
 expect(split.payments.reduce((sum,p)=>sum+p.amount,0)).toBe(livingBudgetStartPreview(month,month+'-01',rates,'monthStart')!.total)
})
