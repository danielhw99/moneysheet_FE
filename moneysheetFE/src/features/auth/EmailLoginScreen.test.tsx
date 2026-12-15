import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {beforeEach,expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import {ApiError} from '../../api/httpClient'
import EmailLoginScreen from './EmailLoginScreen'
mockDialog()
const auth=vi.hoisted(()=>({busy:false,notice:'',login:vi.fn()}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth,authErrorMessage:()=> '이메일 또는 비밀번호를 확인해 주세요.'}))
beforeEach(()=>{auth.busy=false;auth.notice='';auth.login.mockReset();auth.login.mockResolvedValue(undefined)})
it('keeps login input on failure, toggles password and always requests persistent login',async()=>{
 auth.login.mockRejectedValueOnce(new ApiError(401,'INVALID_CREDENTIALS','bad'));render(<EmailLoginScreen onSignup={vi.fn()}/>);expect(screen.getByRole('button',{name:'로그인'})).toBeDisabled()
 fireEvent.change(screen.getByLabelText('이메일'),{target:{value:' Person@example.com '}});fireEvent.change(screen.getByLabelText('비밀번호'),{target:{value:' long password with spaces '}})
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 표시'}));expect(screen.getByLabelText('비밀번호')).toHaveAttribute('type','text');expect(screen.queryByRole('checkbox',{name:'로그인 유지'})).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'로그인'}))
 await screen.findByRole('alert');expect(screen.getByLabelText('비밀번호')).toHaveValue(' long password with spaces ');expect(auth.login).toHaveBeenCalledWith({email:'person@example.com',password:' long password with spaces ',rememberMe:true})
})
it('shows only the preparation dialog for password recovery and supports registration',async()=>{
 const onSignup=vi.fn();render(<EmailLoginScreen onSignup={onSignup}/>);fireEvent.click(screen.getByRole('button',{name:'비밀번호 찾기'}));expect(screen.getByRole('alertdialog')).toHaveTextContent('준비 중입니다.');fireEvent.click(screen.getByRole('button',{name:'확인'}));await waitFor(()=>expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());expect(auth.login).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'계정 등록'}));expect(onSignup).toHaveBeenCalledTimes(1)
})

it('clears the email through the real field and leaves the password untouched without submitting',()=>{
 render(<EmailLoginScreen onSignup={vi.fn()}/>);const email=screen.getByLabelText('이메일'),password=screen.getByLabelText('비밀번호')
 fireEvent.change(email,{target:{value:'person@example.com'}});fireEvent.change(password,{target:{value:'keep password'}})
 fireEvent.click(email.parentElement!.querySelector('button')!)
 expect(email).toHaveValue('');expect(password).toHaveValue('keep password');expect(email).toHaveFocus()
 expect(screen.getByRole('button',{name:'로그인'})).toBeDisabled();expect(auth.login).not.toHaveBeenCalled()
})
