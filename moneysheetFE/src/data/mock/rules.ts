export { validDate, daysInMonth } from '../../utils/date'
export { recordValue } from '../values'
export { validateRecord } from '../validation'
import type { MoneyRecord, LivingBudget } from '../models'

// Prototype defaults; actual budget configuration is supplied by the service.
export const defaultLivingBudget: LivingBudget = { paymentMode:'threeInstallments',weekday: 11000, saturday: 18000, sunday: 15000 }
export const memoActive = (memo: MoneyRecord, date: string) => memo.date.slice(0, 7) === date.slice(0, 7) && memo.date <= date && (!memo.completedOn || memo.completedOn > date)
export const livingBudgetForDate = (date: string, livingBudget: LivingBudget = defaultLivingBudget, start?:string) => {
  if(start && date<start)return 0
  const day = new Date(date + 'T12:00:00').getDay()
  return (day === 0 ? livingBudget.sunday : day === 6 ? livingBudget.saturday : livingBudget.weekday) ?? 0
}
export const livingBudgetThrough = (month: string, through: number, livingBudget: LivingBudget = defaultLivingBudget, start?:string) => Array.from({ length: through }, (_, i) => livingBudgetForDate(month + '-' + String(i + 1).padStart(2, '0'), livingBudget,start)).reduce((sum, value) => sum + value, 0)
