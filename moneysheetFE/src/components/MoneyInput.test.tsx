import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import MoneyInput from './MoneyInput'

function Controlled() {
 const [value, setValue] = useState('')
 return <MoneyInput aria-label="amount" value={value} onValueChange={setValue}/>
}
it('formats while typing in a controlled input without losing the caret', async () => {
 render(<Controlled/>)
 const input=screen.getByLabelText('amount') as HTMLInputElement
 expect(input).toHaveAttribute('autocomplete','off')
 await userEvent.type(input,'12345')
 expect(input).toHaveValue('12,345')
 input.setSelectionRange(1,1)
 await userEvent.keyboard('9')
 expect(input).toHaveValue('192,345')
 expect(input.selectionStart).toBe(2)
 await userEvent.keyboard('{Backspace}')
 expect(input).toHaveValue('12,345')
 expect(input.selectionStart).toBe(1)
})
it('handles selection replacement, separator deletion and clearing',async()=>{
 render(<MoneyInput aria-label="amount" defaultValue="12,345"/>)
 const input=screen.getByLabelText('amount') as HTMLInputElement
 input.focus();input.setSelectionRange(3,3)
 await userEvent.keyboard('{Backspace}')
 expect(input).toHaveValue('1,345')
 input.setSelectionRange(0,2)
 await userEvent.keyboard('9')
 expect(input).toHaveValue('9,345')
 await userEvent.clear(input)
 expect(input).toHaveValue('')
})
it('preserves invalid comma input and rejects malformed paste',()=>{
 const change=vi.fn()
 render(<MoneyInput aria-label="amount" onValueChange={change}/>)
 const input=screen.getByLabelText('amount')
 fireEvent.change(input,{target:{value:'12,34'}})
 expect(input).toHaveValue('12,34')
 fireEvent.blur(input)
 expect(input).toHaveValue('12,34')
 const accepted=fireEvent.paste(input,{clipboardData:{getData:()=> '1,,000'}})
 expect(accepted).toBe(false)
 expect(input).toHaveValue('12,34')
})
it('formats pasted digits and preserves large integer precision',async()=>{
 render(<MoneyInput aria-label="amount"/>)
 const input=screen.getByLabelText('amount')
 await userEvent.click(input)
 await userEvent.paste('12345678901234567890')
 expect(input).toHaveValue('12,345,678,901,234,567,890')
})

it.each(['{Backspace}', '{Delete}'])('keeps all digits when only the comma is selected and deleted with %s', async key => {
 render(<MoneyInput aria-label="amount" defaultValue="12,345"/>)
 const input=screen.getByLabelText('amount') as HTMLInputElement
 input.focus(); input.setSelectionRange(2,3)
 await userEvent.keyboard(key)
 expect(input).toHaveValue('12,345')
})

it('clears an uncontrolled amount to empty, not zero, and allows formatted input again',async()=>{
 const change=vi.fn();render(<MoneyInput clearable aria-label="예산" defaultValue="12,345" onValueChange={change}/>)
 await userEvent.click(screen.getByRole('button',{name:'금액 지우기'}))
 const input=screen.getByLabelText('예산');expect(input).toHaveValue('');expect(input).toHaveFocus();expect(change).toHaveBeenLastCalledWith('')
 await userEvent.type(input,'5678');expect(input).toHaveValue('5,678')
})
it('clears a controlled amount through its existing value callback',()=>{
 function Amount(){const [value,setValue]=useState('1,000');return <MoneyInput clearable aria-label="예산" value={value} onValueChange={setValue}/>}
 render(<Amount/>);fireEvent.click(screen.getByRole('button',{name:'금액 지우기'}));expect(screen.getByLabelText('예산')).toHaveValue('')
})

it('announces the amount unit while preserving the field name and existing description',()=>{
 render(<><span id="amount-help">하루 기준</span><MoneyInput aria-label="월 ~ 금 하루 예산" aria-describedby="amount-help" defaultValue="11,000"/><MoneyInput aria-label="계좌 잔액" clearable={false}/></>)
 const amount=screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'})
 expect(amount).toHaveAccessibleDescription('하루 기준 금액 단위: 원')
 expect(screen.getByRole('textbox',{name:'계좌 잔액'})).toHaveAccessibleDescription('금액 단위: 원')
 expect(screen.getByRole('button',{name:'금액 지우기'})).toBeInTheDocument()
})
