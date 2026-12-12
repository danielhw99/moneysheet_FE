import { render, screen, fireEvent, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import BudgetCalendarPreview from './BudgetCalendarPreview'

it('shows actual dates and cumulative weekday/weekend budgets, then refreshes edited amounts', () => {
 const { rerender } = render(<BudgetCalendarPreview month="2026-12" amounts={{ weekday: 100, saturday: 200, sunday: 300 }}/>)
 expect(screen.getAllByRole('button')).toHaveLength(31)
 fireEvent.click(screen.getByRole('button', { name: '12월 7일, 하루 예산 100원, 누적 편성 1,000원' }))
 expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('12월 7일, 하루 예산 100원, 누적 편성 1,000원')
 rerender(<BudgetCalendarPreview month="2026-12" amounts={{ weekday: 200, saturday: 200, sunday: 300 }}/>)
 expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName('12월 7일, 하루 예산 200원, 누적 편성 1,500원')
 fireEvent.click(screen.getByRole('button', { name: '12월 31일, 하루 예산 200원, 누적 편성 6,600원' }))
 rerender(<BudgetCalendarPreview month="2028-02" amounts={null}/>)
 expect(screen.getAllByRole('button')).toHaveLength(29)
 expect(within(screen.getByRole('region')).getByRole('button', { pressed: true })).toHaveAccessibleName('2월 29일, 하루 예산 0원, 누적 편성 0원')
 expect(screen.queryByText('6,600원')).not.toBeInTheDocument()
})
