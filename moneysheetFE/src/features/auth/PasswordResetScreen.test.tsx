import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {useState} from 'react'
import {ApiError} from '../../api/httpClient'
import PasswordResetScreen from './PasswordResetScreen'
import {recoveryNotice} from './PasswordResetVerification'
import type {PasswordResetApi} from './passwordResetApi'
const sent=()=>({challengeId:'11111111-1111-4111-8111-111111111111',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60})
beforeEach(()=>{vi.useRealTimers()})
afterEach(()=>{vi.useRealTimers()})
function setup(initial='person@example.com'){
 const request=vi.fn().mockImplementation(async()=>sent()),onBusyChange=vi.fn()
 const api={request,confirm:vi.fn(),complete:vi.fn()} as PasswordResetApi
 function View(){const [email,setEmail]=useState(initial);return <PasswordResetScreen email={email} onEmailChange={setEmail} onBusyChange={onBusyChange} api={api}/>}
 const view=render(<View/>)
 return {request,onBusyChange,view,api}
}
it('clears the inherited address without sending',()=>{
 const {request}=setup()
 expect(screen.getByRole('heading',{name:'비밀번호 찾기'})).toHaveFocus()
 fireEvent.click(screen.getByRole('button',{name:'이메일 주소 지우기'}))
 expect(screen.getByLabelText('이메일 주소')).toHaveValue('')
 expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled();expect(request).not.toHaveBeenCalled()
})
it('normalizes only the address and presents the same eligibility-neutral notice',async()=>{
 const {request,onBusyChange}=setup(' Person@Example.COM ')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 expect(request).toHaveBeenCalledWith('person@example.com')
 expect(screen.getByRole('status')).toHaveTextContent(recoveryNotice)
 expect(screen.getByText('person@example.com')).toBeVisible()
 expect(onBusyChange.mock.calls.slice(0,2)).toEqual([[true],[false]])
})
it.each(['','wrong','person@example','x'.repeat(255)+'@example.com'])('blocks invalid email %s',async value=>{
 const {request}=setup(value)
 fireEvent.submit(screen.getByLabelText('이메일 주소').closest('form')!)
 expect(request).not.toHaveBeenCalled()
})
it('prevents duplicate sends and edits while a request is pending',async()=>{
 const {request}=setup();let finish!:(value:ReturnType<typeof sent>)=>void
 request.mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 fireEvent.submit(screen.getByLabelText('이메일 주소').closest('form')!)
 expect(screen.getByLabelText('이메일 주소')).toBeDisabled();expect(request).toHaveBeenCalledOnce()
 await act(async()=>finish(sent()))
})
it('preserves an address on failure and permits an explicit retry',async()=>{
 const {request}=setup();request.mockRejectedValueOnce(new ApiError(0,'NETWORK','offline'))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 expect(screen.getByRole('alert')).toBeVisible();expect(screen.getByLabelText('이메일 주소')).toHaveValue('person@example.com')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 expect(request).toHaveBeenCalledTimes(2);expect(screen.getByRole('status')).toBeVisible()
})
it('honors server retry-after',async()=>{
 vi.useFakeTimers();const {request}=setup();request.mockRejectedValue(new ApiError(429,'RATE_LIMITED','wait',[],'',12))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 expect(screen.getByRole('button',{name:'12초 후 다시 시도'})).toBeDisabled()
 act(()=>vi.advanceTimersByTime(12000))
 expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeEnabled()
})
it('ignores a late response after leaving',async()=>{
 const {request,view,onBusyChange}=setup();let finish!:(value:ReturnType<typeof sent>)=>void
 request.mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}));view.unmount()
 await act(async()=>finish(sent()));expect(onBusyChange).toHaveBeenLastCalledWith(false)
})

it('removes a verified proof once its original expiry is reached',async()=>{
 vi.useFakeTimers();const {api}=setup()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 vi.mocked(api.confirm).mockResolvedValue({verificationToken:'a'.repeat(43),expiresAt:new Date(Date.now()+600000).toISOString()})
 fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:'001234'}})
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(screen.getByRole('heading',{name:'새 비밀번호를 설정해 주세요.'})).toBeVisible()
 act(()=>vi.advanceTimersByTime(601000))
 expect(screen.queryByRole('heading',{name:'새 비밀번호를 설정해 주세요.'})).toBeNull()
 expect(screen.getByLabelText('이메일 주소')).toHaveValue('person@example.com')
 expect(screen.getByRole('alert')).toHaveTextContent('인증 시간이 만료')
 expect(api.complete).not.toHaveBeenCalled()
})
it('discards the previous challenge when a resend result is uncertain',async()=>{
 vi.useFakeTimers();const {request,api}=setup()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:'001234'}})
 act(()=>vi.advanceTimersByTime(61000))
 request.mockRejectedValueOnce(new ApiError(0,'NETWORK','offline'))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 다시 받기'})))
 expect(screen.queryByLabelText('인증번호')).toBeNull()
 expect(screen.getByLabelText('이메일 주소')).toHaveValue('person@example.com')
 expect(screen.getByRole('alert')).toBeVisible()
 expect(api.confirm).not.toHaveBeenCalled()
})
