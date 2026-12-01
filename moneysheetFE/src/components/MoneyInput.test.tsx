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
