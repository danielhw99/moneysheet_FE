import type { LivingBudgetPaymentMode } from '../../data/models'
import type { LivingBudgetAmounts } from './LivingBudgetSettingsFields'
import { validDate,daysInMonth } from '../../utils/date'
import { budgetAmount } from './budgetInput'
export function livingBudgetStartPreview(month:string,start:string,amounts:LivingBudgetAmounts,mode:LivingBudgetPaymentMode){
 if(!validDate(start)||start.slice(0,7)!==month)return null
 try{
  const livingBudget={weekday:budgetAmount(amounts.weekday),saturday:budgetAmount(amounts.saturday),sunday:budgetAmount(amounts.sunday)}
  const totals=[0,0,0],firstDay=Number(start.slice(8))
  for(let day=firstDay;day<=daysInMonth(month);day++){
   const dow=new Date(`${month}-${String(day).padStart(2,'0')}T12:00:00`).getDay()
   totals[day<=10?0:day<=20?1:2]+=dow===0?livingBudget.sunday:dow===6?livingBudget.saturday:livingBudget.weekday
  }
  const total=totals.reduce((a,b)=>a+b,0)
  const payments = mode==='monthStart' ? [{date:start,amount:total}] : totals.flatMap((amount,index)=>amount>0?[{date:month+'-'+String(Math.max(firstDay,[1,11,21][index])).padStart(2,'0'),amount}]:[])
  return {total,first:mode==='monthStart'?total:totals[firstDay<=10?0:firstDay<=20?1:2],payments}
 }catch{return null}
}
