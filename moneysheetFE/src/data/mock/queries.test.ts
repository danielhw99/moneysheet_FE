import { describe, it, expect } from 'vitest'
import { monthlySummary, dailySummary, budgetSummary, homeSummary } from './queries'
import type { MonthlyBudget, RecordStore } from '../models'

const budget: MonthlyBudget = { month: '2026-11', fixed: [{ id: 'free-allowance', name: '고정여유비', categoryId: 'pocket', amount: 50000 }], livingBudgetStartDate:'2026-11-01',livingBudget: { paymentMode: 'threeInstallments', weekday: 11000, saturday: 11000, sunday: 11000 } }
const empty = (): RecordStore => ({ transactions: [], memos: [], 'fixed-pay': [], income: [], extra: [] })
describe('ordinary fixed budgets and monthly free balance', () => {
  it('starts day one with only livingBudget and gives savings to the same day', () => {
    const records = empty()
    records.transactions.push({ id: '1', date: '2026-11-01', time: '12:00', title: 'meal', amount: 9000, direction: 'expense', categoryId: null, completedOn: null })
    expect(dailySummary('2026-11-01', budget, records)).toMatchObject({ carryoverFreeBalance: 0, availableBeforeSpending: 11000, freeBalance: 2000 })
    expect(dailySummary('2026-11-02', budget, records)).toMatchObject({ carryoverFreeBalance: 2000, availableBeforeSpending: 13000, freeBalance: 13000 })
  })
  it('applies the formula to historical months and never carries money between months', () => {
    const records = empty()
    records.transactions.push({ id: 'past', date: '2026-10-31', time: '12:00', title: 'past', amount: 100000, direction: 'expense', categoryId: null, completedOn: null })
    expect(dailySummary('2026-11-01', budget, records).freeBalance).toBe(11000)
    expect(dailySummary('2026-10-01', { ...budget, month: '2026-10',livingBudgetStartDate:'2026-10-01' }, records).freeBalance).toBe(11000)
  })
  it('carries Daily income in free balance without duplicating it in Main', () => {
    const records = empty()
    records.transactions.push({ id: 'deposit', date: '2026-11-01', time: '12:00', title: 'deposit', amount: 5000, direction: 'income', categoryId: null, completedOn: null })
    records.memos.push({ id: 'memo', date: '2026-11-01', time: '12:00', title: 'temporary', amount: 2000, direction: 'expense', categoryId: null, completedOn: null })
    records.income.push({ id: 'monthly', date: '2026-11-01', time: '12:00', title: 'salary', amount: 7000, direction: 'income', categoryId: null, completedOn: null })
    const day = dailySummary('2026-11-01', budget, records)
    expect(day.freeBalance).toBe(16000)
    expect(day.mainBalance).toBe(day.freeBalance + day.remainingLivingBudget - 2000)
    expect(dailySummary('2026-11-02', budget, records)).toMatchObject({ carryoverFreeBalance: 16000, availableBeforeSpending: 27000, freeBalance: 27000 })
  })
  it('never auto-pays an old allowance ID and counts only recorded payments', () => {
    const records = empty()
    expect(budgetSummary(budget, records).items[0]).toMatchObject({ paid: 0, remaining: 50000, complete: false })
    expect(homeSummary(budget, records, '2026-11-01').days[1].entries.some(entry => entry.kind === 'fixed')).toBe(false)
    records['fixed-pay'].push({ id: 'pay', budgetItemId: 'free-allowance', date: '2026-11-01', time: '12:00', title: 'pay', amount: 20000, direction: 'expense', categoryId: null, completedOn: null })
    expect(budgetSummary(budget, records).items[0]).toMatchObject({ paid: 20000, remaining: 30000, complete: false })
  })
})

it('splits on 1/11/21 including leap months without adding a round to daily free',()=>{
 for(const month of ['2026-11','2024-02']) {
  const b:MonthlyBudget={...budget,month,livingBudgetStartDate:month+'-01',fixed:[]}
  expect(budgetSummary(b,empty()).livingBudgetSummary.installments).toEqual([110000,110000,(month==='2024-02'?9:10)*11000])
  for(const day of [1,10,11,20,21,month==='2024-02'?29:30]) {
   const date=month+'-'+String(day).padStart(2,'0'),d=dailySummary(date,b,empty())
   expect(d.freeBalance).toBe(day*11000)
   expect(d.remainingLivingBudget).toBe(((day<=10?10:day<=20?20:month==='2024-02'?29:30)-day)*11000)
  }
 }
})

it('excludes only earlier livingBudget while carrying earlier spending into the start date',()=>{
 const b={...budget,livingBudgetStartDate:'2026-11-17'},records=empty()
 records.transactions.push({id:'prior',date:'2026-11-16',time:'12:00',title:'prior spending',amount:3000,direction:'expense',categoryId:null,completedOn:null})
 expect(dailySummary('2026-11-16',b,records)).toMatchObject({livingBudgetAmount:0,remainingLivingBudget:0,freeBalance:-3000})
 expect(dailySummary('2026-11-17',b,records)).toMatchObject({livingBudgetAmount:11000,remainingLivingBudget:33000,freeBalance:8000,mainBalance:41000})
 expect(budgetSummary(b,records).livingBudgetSummary.installments).toEqual([0,44000,110000])
})

it('recomputes Daily and Monthly independently after changes to all five record types',()=>{
 const records=empty()
 const date='2026-11-01'
 const base={date,time:'12:00',title:'기록',direction:'expense' as const,categoryId:null,completedOn:null}
 records.transactions.push({...base,id:'1',amount:3000})
 records.memos.push({...base,id:'2',amount:1000})
 records['fixed-pay'].push({...base,id:'3',amount:20000,budgetItemId:'free-allowance'})
 records.extra.push({...base,id:'4',amount:4000})
 records.income.push({...base,id:'5',amount:500000,direction:'income'})
 expect(dailySummary(date,budget,records)).toMatchObject({freeBalance:8000,mainBalance:106000})
 expect(budgetSummary(budget,records).items[0].remaining).toBe(30000)
 expect(monthlySummary(budget,records)).toMatchObject({totalExpense:384000,net:116000})
 records.transactions[0].amount=2000
 records.memos[0].completedOn=date
 records['fixed-pay'].pop()
 records.extra.pop()
 records.income[0].amount=450000
 expect(dailySummary(date,budget,records)).toMatchObject({freeBalance:9000,mainBalance:108000})
 expect(budgetSummary(budget,records).items[0].remaining).toBe(50000)
 expect(monthlySummary(budget,records)).toMatchObject({totalExpense:380000,net:70000})
})

it('excludes previous and next month income and extra records from Monthly totals',()=>{
 const records=empty()
 const base={date:'2026-11-01',time:'12:00',title:'현재 월',categoryId:null,completedOn:null}
 records.income.push({...base,id:'current-income',amount:500000,direction:'income'})
 records.extra.push({...base,id:'current-extra',amount:4000,direction:'expense'})
 const expected={income:500000,extra:4000,totalExpense:384000,net:116000}
 expect(monthlySummary(budget,records)).toMatchObject(expected)
 for(const date of ['2026-10-31','2026-12-01']){
  records.income.push({...base,date,id:date+'-income',amount:700000,direction:'income'})
  records.extra.push({...base,date,id:date+'-extra',amount:8000,direction:'expense'})
 }
 expect(monthlySummary(budget,records)).toMatchObject(expected)
})
