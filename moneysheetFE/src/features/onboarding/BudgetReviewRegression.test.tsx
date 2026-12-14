import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import BudgetStartScreen from './BudgetStartScreen'
import QuickBudgetRecommendationScreen from './QuickBudgetRecommendationScreen'

it('keeps edited daily amounts on reentry and regenerates only for a new target', () => {
 render(<BudgetStartScreen month="2026-12" onDetailedSetup={vi.fn()} onQuickComplete={vi.fn()}/>)
 fireEvent.click(screen.getByRole('button',{name:'빠른 시작'}))
 fireEvent.change(screen.getByRole('textbox',{name:'월 예산을 적어주세요'}),{target:{value:'300000'}})
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 fireEvent.change(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'}),{target:{value:'12345'}})
 fireEvent.click(screen.getByRole('button',{name:'월 예산 다시 입력'}))
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'})).toHaveValue('12,345')
 fireEvent.click(screen.getByRole('button',{name:'월 예산 다시 입력'}))
 fireEvent.change(screen.getByRole('textbox',{name:'월 예산을 적어주세요'}),{target:{value:'600000'}})
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'})).not.toHaveValue('12,345')
})

it('allows valid detailed daily amounts even when their month total exceeds the quick limit', () => {
 const props = {month:'2026-12',target:300000,onBack:vi.fn(),onComplete:vi.fn(),showTransferNotice:false,values:{weekday:'9999999999',saturday:'9999999999',sunday:'9999999999'}}
 const view = render(<QuickBudgetRecommendationScreen {...props} enforceMonthlyLimit={false}/>)
 expect(screen.getByRole('button',{name:'다음'})).toBeEnabled()
 view.rerender(<QuickBudgetRecommendationScreen {...props}/>)
 expect(screen.getByRole('button',{name:'다음'})).toBeDisabled()
})
