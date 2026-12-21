import {fireEvent,render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import PasswordResetScreen from './PasswordResetScreen'
it('shows the address, clears it and keeps sending unavailable before API wiring',()=>{
 const onEmailChange=vi.fn()
 render(<PasswordResetScreen email="person@example.com" onEmailChange={onEmailChange}/>)
 expect(screen.getByRole('heading',{name:'비밀번호 찾기'})).toHaveFocus()
 expect(screen.getByLabelText('이메일 주소')).toHaveValue('person@example.com')
 fireEvent.click(screen.getByRole('button',{name:'이메일 주소 지우기'}))
 expect(onEmailChange).toHaveBeenCalledWith('')
 expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled()
})
