import LivingBudgetPaymentInstructions from './LivingBudgetPaymentInstructions'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import { useEffect, useState } from 'react'
import type { LivingBudget, LivingBudgetPaymentMode } from '../../data/models'
import type { Screen } from '../../types/navigation'
import { useDataQuery } from '../../data/useDataQuery'
import { errorMessage, useDataAccess } from '../../data/DataProvider'
import { currentMonth } from '../../utils/date'
import Header from '../../components/Header'
import QueryStatus from '../../components/QueryStatus'
import LivingBudgetSettingsFields, { type LivingBudgetAmounts } from './LivingBudgetSettingsFields'
import { budgetAmount } from './budgetInput'

export default function LivingBudgetSettingsScreen({month,go}:{month:string;go:(screen:Screen)=>void}) {
 const query=useDataQuery(`living-budget-settings:${month}`,api=>api.getBudget(month))
 return <main className="detail-shell budget-detail"><Header title="생활 예산 설정" onBack={()=>go('monthly')}/><p className="notice">{month} 생활 예산 설정</p>
  <QueryStatus {...query}/>
  {query.data&&!query.loading&&!query.error&&<p className="notice">생활 예산 시작일: {query.data.livingBudgetStartDate} · 시작일은 변경할 수 없어요.</p>}
  {query.data && <LivingBudgetSettingsForm key={month} month={month} livingBudget={query.data.livingBudget} blocked={query.loading||!!query.error}/>}
  {query.errorCode==='BUDGET_NOT_READY'&&<button className="primary-button" onClick={()=>go('basic')}>월 예산 준비</button>}
 </main>
}
function LivingBudgetSettingsForm({month,livingBudget,blocked:queryBlocked}:{month:string;livingBudget:Readonly<LivingBudget>;blocked:boolean}) {
 const {mutate,pending}=useDataAccess()
 const [mode,setMode]=useState<LivingBudgetPaymentMode>(livingBudget.paymentMode)
 const [amounts,setAmounts]=useState<LivingBudgetAmounts>({weekday:livingBudget.weekday===null?'':String(livingBudget.weekday),saturday:livingBudget.saturday===null?'':String(livingBudget.saturday),sunday:livingBudget.sunday===null?'':String(livingBudget.sunday)})
 const [dirty,setDirty]=useState(false)
 useEffect(()=>{
  if(dirty||queryBlocked||pending)return
  setMode(livingBudget.paymentMode)
  setAmounts({weekday:livingBudget.weekday===null?'':String(livingBudget.weekday),saturday:livingBudget.saturday===null?'':String(livingBudget.saturday),sunday:livingBudget.sunday===null?'':String(livingBudget.sunday)})
 },[livingBudget,dirty,queryBlocked,pending])
 const [error,setError]=useState(''),[saved,setSaved]=useState(false),[saving,setSaving]=useState(false)
 const blocked=queryBlocked||pending||saving||month!==currentMonth()
 const save=async(event:React.FormEvent)=>{
  event.preventDefault();if(blocked)return
  setError('');setSaved(false)
  try {
   const input:LivingBudget={paymentMode:mode,weekday:budgetAmount(amounts.weekday),saturday:budgetAmount(amounts.saturday),sunday:budgetAmount(amounts.sunday)}
   setSaving(true)
   const result=await mutate(api=>api.updateLivingBudget(month,input))
   setMode(result.livingBudget.paymentMode)
   setAmounts({weekday:result.livingBudget.weekday===null?'':String(result.livingBudget.weekday),saturday:result.livingBudget.saturday===null?'':String(result.livingBudget.saturday),sunday:result.livingBudget.sunday===null?'':String(result.livingBudget.sunday)})
   setDirty(false);setSaved(true)
  }catch(e){setError(errorMessage(e))}finally{setSaving(false)}
 }
  useUnsavedChanges(dirty && !saved)
 return <form autoComplete="off" className="record-form living-budget-settings-form" onSubmit={save} noValidate>
  <LivingBudgetSettingsFields mode={mode} setMode={value=>{setError('');setDirty(true);setMode(value);setSaved(false)}} amounts={amounts} setAmounts={value=>{setError('');setDirty(true);setAmounts(value);setSaved(false)}} disabled={blocked}/>
  <aside className="living-budget-payment-instructions" aria-label="예산 지급 안내"><LivingBudgetPaymentInstructions mode={mode}/></aside>
  {month!==currentMonth()&&<p className="form-help">지난달 생활 예산 설정은 변경할 수 없어요.</p>}
  {error&&<p role="alert" className="field-error">{error}</p>}{saved&&<p role="status">생활 예산 설정을 저장했어요.</p>}
  <button className="primary-button" disabled={blocked} aria-busy={saving}>{saving?'저장 중…':'저장'}</button>
 </form>
}
