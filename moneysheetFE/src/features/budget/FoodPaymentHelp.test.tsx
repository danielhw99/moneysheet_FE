import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import FoodPaymentHelp from './FoodPaymentHelp'
it('opens the installment instructions on hover and closes with Escape',()=>{
 render(<FoodPaymentHelp mode="threeInstallments"/>);const button=screen.getByRole('button',{name:'식비 입금 방식 안내'})
 fireEvent.mouseEnter(button);expect(screen.getByRole('tooltip')).toHaveTextContent('2차는 11일');expect(screen.getByRole('tooltip')).toHaveTextContent('실제 은행 이체')
 fireEvent.keyDown(document,{key:'Escape'});expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
it('supports touch click and keyboard focus, uses the selected mode and closes outside',()=>{
 render(<FoodPaymentHelp mode="monthStart"/>);const button=screen.getByRole('button',{name:'식비 입금 방식 안내'})
 fireEvent.click(button);expect(screen.getByRole('tooltip')).toHaveTextContent('한 달 식비 전액');expect(screen.getByRole('tooltip')).not.toHaveTextContent('2차는')
 fireEvent.pointerDown(document.body);expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
 fireEvent.focus(button);expect(button).toHaveAttribute('aria-describedby',screen.getByRole('tooltip').id)
 fireEvent.blur(button);expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
})
