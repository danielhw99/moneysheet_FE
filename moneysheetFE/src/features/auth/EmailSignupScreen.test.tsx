import {useState} from 'react'
import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {beforeEach,expect,it,vi} from 'vitest'
import EmailSignupScreen,{emptyEmailSignupDraft} from './EmailSignupScreen'
const auth=vi.hoisted(()=>({busy:false,signup:vi.fn(),requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn()}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth}))
vi.mock('./GoogleAuthEntry',()=>({default:({buttonLabel}:{buttonLabel:string})=><button>{buttonLabel}</button>}))
beforeEach(()=>{auth.busy=false;vi.clearAllMocks();auth.requestEmailVerification.mockResolvedValue({challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60});auth.confirmEmailVerification.mockResolvedValue({verificationToken:'A'.repeat(43),expiresAt:new Date(Date.now()+600000).toISOString()})})
function Harness({next=vi.fn(),login=vi.fn()}:{next?:()=>void;login?:()=>void}){const [draft,setDraft]=useState(emptyEmailSignupDraft);return <EmailSignupScreen draft={draft} onChange={setDraft} onNext={next} onLogin={login}/>}
it('requires verification and matching passwords, then advances without creating an account',async()=>{
 const next=vi.fn();render(<Harness next={next}/>);const button=screen.getByRole('button',{name:'다음'})
 expect(button).toBeDisabled();expect(screen.queryByLabelText('닉네임')).not.toBeInTheDocument()
 fireEvent.change(screen.getByLabelText('이메일'),{target:{value:'a@b@example.com'}});expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled()
 fireEvent.change(screen.getByLabelText('이메일'),{target:{value:'Person@example.com'}})
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}));await waitFor(()=>expect(auth.requestEmailVerification).toHaveBeenCalledWith('person@example.com'))
 fireEvent.change(await screen.findByLabelText('인증번호'),{target:{value:'012345'}});fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}));await screen.findByText('이메일 인증이 완료됐어요.')
 fireEvent.change(screen.getByLabelText('비밀번호',{exact:true}),{target:{value:'가나다라마바사아자차'}})
 fireEvent.change(screen.getByLabelText('비밀번호 확인',{exact:true}),{target:{value:'different'}});expect(button).toBeDisabled()
 fireEvent.change(screen.getByLabelText('비밀번호 확인',{exact:true}),{target:{value:'가나다라마바사아자차'}});expect(button).toBeEnabled();fireEvent.click(button)
 expect(next).toHaveBeenCalledTimes(1);expect(auth.signup).not.toHaveBeenCalled()
 fireEvent.change(screen.getByLabelText('이메일'),{target:{value:'other@example.com'}});expect(button).toBeDisabled();expect(screen.queryByText('이메일 인증이 완료됐어요.')).not.toBeInTheDocument()
})
it('toggles password visibility without losing input and exposes the login action',()=>{
 const login=vi.fn();render(<Harness login={login}/>)
 const password=screen.getByLabelText('비밀번호',{exact:true});fireEvent.change(password,{target:{value:'password1234'}})
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 표시'}));expect(password).toHaveAttribute('type','text');expect(password).toHaveValue('password1234')
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 숨기기'}));expect(password).toHaveAttribute('type','password')
 expect(screen.getByRole('button',{name:'Google로 시작하기'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'로그인'}));expect(login).toHaveBeenCalledTimes(1)
})

it('counts signup passwords by Unicode code points and rechecks confirmation after edits',()=>{
 render(<Harness/>)
 const password=screen.getByLabelText('비밀번호',{exact:true}),confirmation=screen.getByLabelText('비밀번호 확인',{exact:true})
 for(const count of [9,10,20,21]){
  fireEvent.change(password,{target:{value:'😀'.repeat(count)}})
  expect(screen.getByRole('button',{name:'다음'})).toBeDisabled()
  fireEvent.blur(password)
  expect(password).toHaveAttribute('aria-invalid',String(count<10||count>20))
 }
 fireEvent.change(password,{target:{value:' secure pass! '}});fireEvent.change(confirmation,{target:{value:' secure pass! '}})
 fireEvent.blur(confirmation);expect(confirmation).toHaveAttribute('aria-invalid','false')
 fireEvent.change(password,{target:{value:'different pass!'}})
 expect(confirmation).toHaveAttribute('aria-invalid','true')
 expect(confirmation).toHaveValue(' secure pass! ');expect(screen.getByRole('button',{name:'다음'})).toBeDisabled()
})
