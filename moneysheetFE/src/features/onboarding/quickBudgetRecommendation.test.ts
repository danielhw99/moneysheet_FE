import { expect, it } from 'vitest'
import { monthDayCounts, monthlyFoodTotal, recommendDailyFood } from './quickBudgetRecommendation'
it('counts actual weekdays including leap-year February', () => {
 expect(monthDayCounts('2026-12')).toEqual({ weekday: 23, saturday: 4, sunday: 4 })
 expect(monthDayCounts('2028-02')).toEqual({ weekday: 21, saturday: 4, sunday: 4 })
})
it('finds a close balanced plan and exposes an unavoidable difference', () => {
 const december = recommendDailyFood('2026-12', 300000)
 expect(monthlyFoodTotal(monthDayCounts('2026-12'), december)).toBe(300000)
 expect(Math.max(...Object.values(december)) - Math.min(...Object.values(december))).toBeLessThanOrEqual(10)
 const february = recommendDailyFood('2027-02', 300001)
 expect(monthlyFoodTotal(monthDayCounts('2027-02'), february)).toBe(300000)
})
it('keeps every daily amount positive at the minimum and handles the maximum budget', () => {
 expect(recommendDailyFood('2026-12', 31)).toEqual({ weekday: 1, saturday: 1, sunday: 1 })
 expect(() => recommendDailyFood('2026-12', 30)).toThrow('31원')
 expect(() => recommendDailyFood('2026-12', 10000000000)).toThrow()
 const food = recommendDailyFood('2026-12', 9999999999)
 expect(monthlyFoodTotal(monthDayCounts('2026-12'), food)).toBe(9999999999)
})
