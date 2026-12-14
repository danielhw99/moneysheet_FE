import { httpClient, type HttpClient } from '../api/httpClient'
import type { AnalysisDataAccess, AnalysisGroup, AnalysisMonth } from './analysisModels'
import { protocol, object, positiveTotal, id, text, array, month } from './apiValidation'
import { readMonthlySummary } from './summaryApi'

const total = (rows: readonly AnalysisGroup[]) => positiveTotal(rows.reduce((sum,row)=>sum+row.amount,0))
const same = (actual: unknown, expected: unknown) => { if(actual!==expected)protocol() }
function groups(value: unknown): AnalysisGroup[] {
 const rows=array(value).map(value=>{const row=object(value);return {id:row.id===null?null:id(row.id),name:text(row.name),amount:positiveTotal(row.amount)}})
 if(new Set(rows.map(row=>row.id)).size!==rows.length)protocol()
 return rows
}
export function createAnalysisApi(client: HttpClient = httpClient): AnalysisDataAccess {
 const path=(selected:string)=>`/months/${month(selected)}/analysis`
 return {
  async getAnalysisMonths() {
   const items=array(object(await client.get('/analysis/months')).items).map((value):AnalysisMonth=>{
    const row=object(value)
    if(typeof row.month!=='string'||! /^(?!0000)[0-9]{4}-(0[1-9]|1[0-2])$/.test(row.month)||(row.status!=='ready'&&row.status!=='draft'))return protocol()
    return {month:row.month,status:row.status}
   })
   if(items.some((row,index)=>index>0&&items[index-1].month<=row.month))protocol()
   return items
  },
  async getMonthAnalysis(selected) {
   const d=object(await client.get(path(selected)));same(d.month,selected)
   const budgetSummary=readMonthlySummary(d.budgetSummary,selected),p=object(d.paymentUsage),rows=groups(p.rows)
   const transactionExpense=positiveTotal(p.transactionExpense),fixedPaid=positiveTotal(p.fixedPaid),sum=positiveTotal(p.total)
   same(sum,total(rows));same(sum,positiveTotal(transactionExpense+fixedPaid))
   same(BigInt(budgetSummary.basicTotal),BigInt(budgetSummary.fixedBudget)+BigInt(budgetSummary.livingBudgetAmount))
   same(BigInt(budgetSummary.totalExpense),BigInt(budgetSummary.basicTotal)+BigInt(budgetSummary.extra))
   same(BigInt(budgetSummary.net),BigInt(budgetSummary.income)-BigInt(budgetSummary.totalExpense))
   return {month:selected,budgetSummary,paymentUsage:{transactionExpense,fixedPaid,total:sum,rows}}
  },
  async getTransactionAnalysis(selected,direction,groupBy) {
   if(!['expense','income'].includes(direction)||!['category','paymentMethod'].includes(groupBy))return protocol()
   const d=object(await client.get(path(selected)+'/transactions?'+new URLSearchParams({direction,groupBy})))
   same(d.month,selected);same(d.direction,direction);same(d.groupBy,groupBy)
   const rows=groups(d.rows),sum=positiveTotal(d.total);same(sum,total(rows))
   return {month:selected,direction,groupBy,total:sum,rows}
  },
  async getFixedAnalysis(selected,groupBy) {
   if(!['budgetItem','paymentMethod'].includes(groupBy))return protocol()
   const d=object(await client.get(path(selected)+'/fixed-payments?'+new URLSearchParams({groupBy})))
   same(d.month,selected);same(d.groupBy,groupBy)
   const base=groups(d.rows),raw=array(d.rows)
   const rows=base.map((row,index)=>{
    const item=object(raw[index])
    if(groupBy==='paymentMethod'){same(item.budget,null);same(item.remaining,null);return {...row,budget:null,remaining:null}}
    const budget=positiveTotal(item.budget),remaining=positiveTotal(item.remaining)
    if(row.id===null)protocol();same(budget,positiveTotal(row.amount+remaining))
    return {...row,budget,remaining}
   })
   const budgetTotal=positiveTotal(d.budgetTotal),paidTotal=positiveTotal(d.paidTotal),remainingTotal=positiveTotal(d.remainingTotal)
   same(paidTotal,total(rows));same(budgetTotal,positiveTotal(paidTotal+remainingTotal))
   if(groupBy==='budgetItem')same(budgetTotal,positiveTotal(rows.reduce((sum,row)=>sum+(row.budget??0),0)))
   return {month:selected,groupBy,budgetTotal,paidTotal,remainingTotal,rows}
  },
 }
}
