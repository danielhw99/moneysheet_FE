import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import LivingBudgetPaymentHelp from './LivingBudgetPaymentHelp'
afterEach(()=>vi.useRealTimers())
it('opens the installment instructions on hover and closes with Escape',()=>{
 render(<LivingBudgetPaymentHelp mode="threeInstallments"/>);const button=screen.getByRole('button',{name:'예산 지급 방식 안내'})
 fireEvent.mouseEnter(button);expect(screen.getByRole('tooltip')).toHaveTextContent('2차는 11일');expect(screen.getByRole('tooltip')).toHaveTextContent('실제 은행 이체')
 fireEvent.keyDown(document,{key:'Escape'});expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
it('supports touch click and keyboard focus, uses the selected mode and closes outside',()=>{
 render(<LivingBudgetPaymentHelp mode="monthStart"/>);const button=screen.getByRole('button',{name:'예산 지급 방식 안내'})
 fireEvent.click(button);expect(screen.getByRole('tooltip')).toHaveTextContent('한 달 생활 예산 전액');expect(screen.getByRole('tooltip')).not.toHaveTextContent('2차는')
 fireEvent.pointerDown(document.body);expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
 fireEvent.focus(button);expect(button).toHaveAttribute('aria-describedby',screen.getByRole('tooltip').id)
 vi.useFakeTimers();fireEvent.blur(button);act(()=>vi.advanceTimersByTime(180));expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})

it('keeps the popup open across the gap and closes after both regions are left',()=>{
 vi.useFakeTimers();render(<LivingBudgetPaymentHelp mode="threeInstallments"/>);
 const button=screen.getByRole('button',{name:'예산 지급 방식 안내'})
 fireEvent.mouseEnter(button);fireEvent.mouseLeave(button);act(()=>vi.advanceTimersByTime(100))
 const popup=screen.getByRole('tooltip');fireEvent.mouseEnter(popup);act(()=>vi.advanceTimersByTime(200));expect(popup).toBeInTheDocument()
 fireEvent.mouseLeave(popup);act(()=>vi.advanceTimersByTime(180));expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
it('does not close on pointer leave while the trigger has keyboard focus',()=>{
 vi.useFakeTimers();render(<LivingBudgetPaymentHelp mode="monthStart"/>);
 const button=screen.getByRole('button',{name:'예산 지급 방식 안내'})
 act(()=>button.focus());fireEvent.mouseLeave(button);act(()=>vi.advanceTimersByTime(300));expect(screen.getByRole('tooltip')).toBeInTheDocument()
 fireEvent.keyDown(document,{key:'Escape'});expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
