import {act,fireEvent,render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import {BackNavigation} from '../../navigation/BackNavigation'
import BudgetStartScreen from './BudgetStartScreen'
mockDialog()

it('returns quick setup to its choice and restores both target and edited daily budgets',()=>{
 const save=vi.fn(),detailed=vi.fn()
 render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><BudgetStartScreen month="2026-12" onDetailedSetup={detailed} onQuickComplete={save}/></BackNavigation>)
 fireEvent.click(screen.getByRole('button',{name:'빠른 시작'}))
 fireEvent.change(screen.getByRole('textbox',{name:'월 예산을 적어주세요'}),{target:{value:'330000'}})
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 fireEvent.change(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'}),{target:{value:'12000'}})
 act(()=>window.dispatchEvent(new PopStateEvent('popstate')))
 expect(screen.getByRole('textbox',{name:'월 예산을 적어주세요'})).toHaveValue('330,000')
 fireEvent.click(screen.getByRole('button',{name:'시작하기로 돌아가기'}))
 expect(screen.getByRole('button',{name:'예산 상세 설정'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'빠른 시작'}));fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'})).toHaveValue('12,000')
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(save).not.toHaveBeenCalled()
})

it('blocks quick entry and internal back when the parent is saving',()=>{
 const ui=(disabled:boolean)=><BudgetStartScreen month="2026-12" disabled={disabled} onDetailedSetup={vi.fn()} onQuickComplete={vi.fn()}/>
 const view=render(ui(false));fireEvent.click(screen.getByRole('button',{name:'빠른 시작'}));view.rerender(ui(true))
 expect(screen.getByRole('button',{name:'시작하기로 돌아가기'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'다음'})).toBeDisabled()
 view.rerender(ui(false));fireEvent.click(screen.getByRole('button',{name:'시작하기로 돌아가기'}));view.rerender(ui(true))
 expect(screen.getByRole('button',{name:'빠른 시작'})).toBeDisabled();expect(screen.getByRole('button',{name:'예산 상세 설정'})).toBeDisabled()
})
