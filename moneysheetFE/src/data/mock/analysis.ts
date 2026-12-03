import { ApiError } from '../../api/httpClient'
import type { AnalysisDataAccess, AnalysisGroup, FixedAnalysisRow } from '../analysisModels'
import type { Category, MonthlyBudget, PaymentMethod, RecordStore, MoneyRecord } from '../models'
import { monthlySummary } from './queries'
import { positiveTotal } from '../apiValidation'

export function createMockAnalysis(budgets: Record<string,MonthlyBudget>, records: RecordStore, categories: Category[], methods: PaymentMethod[]): AnalysisDataAccess {
 const ready=(month:string)=>{const value=budgets[month];if(!value)throw new ApiError(409,'BUDGET_NOT_READY','월 예산 설정을 먼저 완료해주세요.');return value}
 const sum=(rows:readonly {amount:number}[])=>positiveTotal(rows.reduce((total,row)=>total+row.amount,0))
 const sort=<T extends AnalysisGroup>(rows:T[])=>rows.sort((a,b)=>b.amount-a.amount||(a.id===null?1:b.id===null?-1:a.id.localeCompare(b.id,undefined,{numeric:true})))
 const group=(rows:MoneyRecord[],field:'categoryId'|'paymentMethodId',direction:'income'|'expense')=>{
  const result=new Map<string|null,AnalysisGroup>()
  for(const row of rows){
   const item=field==='categoryId'?categories.find(item=>item.id===row.categoryId&&item.scope==='mainTransaction'&&item.direction===direction):methods.find(item=>item.id===row.paymentMethodId&&item.direction===direction)
   const id=item?.id??null,previous=result.get(id)
   result.set(id,{id,name:item?.name??(field==='categoryId'?'미분류':'미지정'),amount:positiveTotal((previous?.amount??0)+row.amount)})
  }
  return sort([...result.values()])
 }
 const transactions=(month:string,direction:'income'|'expense')=>records.transactions.filter(row=>row.date.slice(0,7)===month&&row.direction===direction)
 const payments=(month:string)=>{const budget=ready(month);return records['fixed-pay'].filter(row=>row.date.slice(0,7)===month&&budget.fixed.some(item=>item.id===row.budgetItemId))}
 return {
  async getAnalysisMonths(){return Object.keys(budgets).sort().reverse().map(month=>({month,status:'ready' as const}))},
  async getMonthAnalysis(month){
   const budget=ready(month),tx=transactions(month,'expense'),fixed=payments(month),rows=group([...tx,...fixed],'paymentMethodId','expense')
   return {month,budgetSummary:monthlySummary(budget,records),paymentUsage:{transactionExpense:sum(tx),fixedPaid:sum(fixed),total:sum(rows),rows}}
  },
  async getTransactionAnalysis(month,direction,groupBy){
   ready(month);const rows=group(transactions(month,direction),groupBy==='category'?'categoryId':'paymentMethodId',direction)
   return {month,direction,groupBy,total:sum(rows),rows}
  },
  async getFixedAnalysis(month,groupBy){
   const budget=ready(month),paid=payments(month),budgetTotal=sum(budget.fixed),paidTotal=sum(paid)
   const rows:FixedAnalysisRow[]=groupBy==='budgetItem'?sort(budget.fixed.map(item=>{const amount=sum(paid.filter(row=>row.budgetItemId===item.id));return {id:item.id,name:item.name,amount,budget:item.amount,remaining:item.amount-amount}}))
    :group(paid,'paymentMethodId','expense').map(row=>({...row,budget:null,remaining:null}))
   return {month,groupBy,budgetTotal,paidTotal,remainingTotal:budgetTotal-paidTotal,rows}
  },
 }
}
