export type DailyLivingBudgetAmounts = { weekday: number; saturday: number; sunday: number }
export function monthDayCounts(month: string): DailyLivingBudgetAmounts {
 if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('관리 월을 확인해 주세요.')
 const [year, value] = month.split('-').map(Number)
 const days = new Date(year, value, 0).getDate()
 const counts = { weekday: 0, saturday: 0, sunday: 0 }
 for (let day = 1; day <= days; day++) {
  const weekday = new Date(year, value - 1, day).getDay()
  counts[weekday === 0 ? 'sunday' : weekday === 6 ? 'saturday' : 'weekday']++
 }
 return counts
}
export function monthlyLivingBudgetTotal(counts: DailyLivingBudgetAmounts, amounts: DailyLivingBudgetAmounts) {
 return counts.weekday * amounts.weekday + counts.saturday * amounts.saturday + counts.sunday * amounts.sunday
}
export function recommendDailyLivingBudget(month: string, target: number): DailyLivingBudgetAmounts {
 const counts = monthDayCounts(month), days = counts.weekday + counts.saturday + counts.sunday
 if (!Number.isSafeInteger(target) || target < days || target > 9999999999) throw new Error(`이번 달 월 예산은 ${days}원부터 입력해 주세요.`)
 const base = Math.floor(target / days)
 let best: DailyLivingBudgetAmounts = { weekday: base, saturday: base, sunday: base }
 let score = [Math.abs(monthlyLivingBudgetTotal(counts, best) - target), 0, 0]
 // A month's weekday count is below 32. This window covers all rounding residues
 // while keeping the three daily rates close to the same per-day allowance.
 for (let saturday = Math.max(1, base - 31); saturday <= base + 31; saturday++) {
  for (let sunday = Math.max(1, base - 31); sunday <= base + 31; sunday++) {
   const weekday = Math.max(1, Math.round((target - saturday * counts.saturday - sunday * counts.sunday) / counts.weekday))
   const candidate = { weekday, saturday, sunday }, total = monthlyLivingBudgetTotal(counts, candidate)
   if (total > 9999999999) continue
   const next = [Math.abs(total - target), total > target ? 1 : 0, Math.max(weekday, saturday, sunday) - Math.min(weekday, saturday, sunday)]
   const first = next.findIndex((value, index) => value !== score[index])
   if (first >= 0 && next[first] < score[first]) { best = candidate; score = next }
  }
 }
 return best
}
