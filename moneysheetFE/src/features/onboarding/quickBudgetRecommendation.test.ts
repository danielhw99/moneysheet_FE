import { expect, it } from 'vitest'
import { monthDayCounts, monthlyLivingBudgetTotal, recommendDailyLivingBudget } from './quickBudgetRecommendation'
it('counts actual weekdays including leap-year February', () => {
 expect(monthDayCounts('2026-12')).toEqual({ weekday: 23, saturday: 4, sunday: 4 })
 expect(monthDayCounts('2028-02')).toEqual({ weekday: 21, saturday: 4, sunday: 4 })
})
it('finds a close balanced plan and exposes an unavoidable difference', () => {
 const december = recommendDailyLivingBudget('2026-12', 300000)
 expect(monthlyLivingBudgetTotal(monthDayCounts('2026-12'), december)).toBe(300000)
 expect(Math.max(...Object.values(december)) - Math.min(...Object.values(december))).toBeLessThanOrEqual(10)
 const february = recommendDailyLivingBudget('2027-02', 300001)
 expect(monthlyLivingBudgetTotal(monthDayCounts('2027-02'), february)).toBe(300000)
})
it('keeps every daily amount positive at the minimum and handles the maximum budget', () => {
 expect(recommendDailyLivingBudget('2026-12', 31)).toEqual({ weekday: 1, saturday: 1, sunday: 1 })
 expect(() => recommendDailyLivingBudget('2026-12', 30)).toThrow('31원')
 expect(() => recommendDailyLivingBudget('2026-12', 10000000000)).toThrow()
 const livingBudget = recommendDailyLivingBudget('2026-12', 9999999999)
 expect(monthlyLivingBudgetTotal(monthDayCounts('2026-12'), livingBudget)).toBe(9999999999)
})
