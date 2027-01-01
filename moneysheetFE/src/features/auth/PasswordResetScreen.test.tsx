import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {useState} from 'react'
import {ApiError} from '../../api/httpClient'
import PasswordResetScreen from './PasswordResetScreen'
import {recoveryNotice} from './PasswordResetVerification'
import {PasswordResetNotSentError,type PasswordResetApi} from './passwordResetApi'
const sent=()=>({challengeId:'11111111-1111-4111-8111-111111111111',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60})
beforeEach(()=>{vi.useRealTimers()})
afterEach(()=>{vi.useRealTimers()})
function setup(initial='person@example.com'){
 const request=vi.fn().mockImplementation(async()=>sent()),onBusyChange=vi.fn(),onLogin=vi.fn(),registerBack=vi.fn()
 const api={request,confirm:vi.fn(),complete:vi.fn()} as PasswordResetApi
 function View(){const [email,setEmail]=useState(initial);return <PasswordResetScreen email={email} onEmailChange={setEmail} onBusyChange={onBusyChange} onLogin={onLogin} registerBack={registerBack} api={api}/>}
 const view=render(<View/>)
 return {request,onBusyChange,onLogin,registerBack,view,api}
}
it('clears the inherited address without sending',()=>{
 const {request}=setup()
 expect(screen.getByRole('heading',{name:'비밀번호 찾기'})).toHaveFocus()
 expect(screen.getByText('계정에 등록된 이메일 주소를 입력해 주세요.')).toBeInTheDocument()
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

async function enterNewPassword(api:PasswordResetApi){
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 vi.mocked(api.confirm).mockResolvedValue({verificationToken:'a'.repeat(43),expiresAt:new Date(Date.now()+600000).toISOString()})
 fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:'001234'}})
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 fireEvent.change(screen.getByLabelText('새 비밀번호',{exact:true}),{target:{value:'NewPassword123'}})
 fireEvent.change(screen.getByLabelText('비밀번호 확인',{exact:true}),{target:{value:'NewPassword123'}})
}
it('completes once and removes secret inputs with an explicit login instruction',async()=>{
 const {api,onBusyChange}=setup();await enterNewPassword(api)
 let finish!:()=>void;vi.mocked(api.complete).mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}))
 fireEvent.submit(screen.getByLabelText('새 비밀번호',{exact:true}).closest('form')!)
 expect(api.complete).toHaveBeenCalledExactlyOnceWith({email:'person@example.com',verificationToken:'a'.repeat(43),newPassword:'NewPassword123'})
 expect(screen.getByLabelText('새 비밀번호',{exact:true})).toBeDisabled()
 await act(async()=>finish())
 expect(screen.getByRole('heading',{name:'비밀번호를 변경했어요.'})).toHaveFocus()
 expect(screen.getByRole('status')).toHaveTextContent('모든 기기에서 로그아웃')
 expect(screen.queryByLabelText('새 비밀번호',{exact:true})).toBeNull()
 expect(onBusyChange).toHaveBeenLastCalledWith(false)
})
it('permits explicit retry when CSRF fails before submission',async()=>{
 const {api}=setup();await enterNewPassword(api)
 vi.mocked(api.complete).mockRejectedValueOnce(new PasswordResetNotSentError(new ApiError(0,'NETWORK','offline'))).mockResolvedValueOnce()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'})))
 expect(screen.getByRole('alert')).toBeVisible();expect(screen.getByLabelText('새 비밀번호',{exact:true})).toHaveValue('NewPassword123')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'})))
 expect(api.complete).toHaveBeenCalledTimes(2);expect(screen.getByRole('heading',{name:'비밀번호를 변경했어요.'})).toBeVisible()
})
it('keeps inputs for a definitive policy rejection',async()=>{
 const {api}=setup();await enterNewPassword(api);vi.mocked(api.complete).mockRejectedValue(new ApiError(400,'VALIDATION','invalid'))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'})))
 expect(screen.getByRole('alert')).toBeVisible();expect(screen.getByLabelText('새 비밀번호',{exact:true})).toHaveValue('NewPassword123')
 expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled()
})
it.each([new ApiError(0,'NETWORK','offline'),new ApiError(503,'HTTP_ERROR','unavailable'),new ApiError(200,'PROTOCOL','invalid')])('does not resubmit an uncertain completion result',async error=>{
 const {api}=setup();await enterNewPassword(api);vi.mocked(api.complete).mockRejectedValue(error)
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'})))
 expect(screen.getByRole('heading',{name:'변경 결과를 확인하지 못했어요.'})).toBeVisible()
 expect(screen.queryByRole('button',{name:'비밀번호 변경'})).toBeNull();expect(api.complete).toHaveBeenCalledOnce()
})
it('keeps a pending completion mounted past proof expiry and accepts its definitive success',async()=>{
 vi.useFakeTimers();const {api}=setup();await enterNewPassword(api)
 let finish!:()=>void;vi.mocked(api.complete).mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}));act(()=>vi.advanceTimersByTime(601000))
 expect(screen.getByLabelText('새 비밀번호',{exact:true})).toBeDisabled()
 await act(async()=>finish());expect(screen.getByRole('heading',{name:'비밀번호를 변경했어요.'})).toBeVisible()
})

it('shows the server cooldown as waiting and blocks an early completion retry',async()=>{
 vi.useFakeTimers();const {api}=setup();await enterNewPassword(api)
 vi.mocked(api.complete).mockRejectedValueOnce(new ApiError(429,'RATE_LIMITED','wait',[],'',12)).mockResolvedValueOnce()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'})))
 expect(screen.getByRole('button',{name:'12초 후 다시 시도'})).toBeDisabled()
 expect(screen.getByLabelText('새 비밀번호',{exact:true})).toBeEnabled()
 fireEvent.submit(screen.getByLabelText('새 비밀번호',{exact:true}).closest('form')!);expect(api.complete).toHaveBeenCalledOnce()
 act(()=>vi.advanceTimersByTime(12000))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'})))
 expect(api.complete).toHaveBeenCalledTimes(2);expect(screen.getByRole('heading',{name:'비밀번호를 변경했어요.'})).toBeVisible()
})
it('ignores a completion response after the recovery screen is unmounted',async()=>{
 const {api,view,onLogin,onBusyChange}=setup();await enterNewPassword(api)
 let finish!:()=>void;vi.mocked(api.complete).mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}));view.unmount()
 await act(async()=>finish());expect(onLogin).not.toHaveBeenCalled();expect(onBusyChange).toHaveBeenLastCalledWith(false)
})
it('blocks header back while saving and returns to login from the result',async()=>{
 const {api,onLogin,registerBack}=setup();await enterNewPassword(api)
 let finish!:()=>void;vi.mocked(api.complete).mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}))
 act(()=>expect(registerBack.mock.lastCall![0]()).toBe(true))
 expect(onLogin).not.toHaveBeenCalled();expect(screen.getByLabelText('새 비밀번호',{exact:true})).toBeDisabled()
 await act(async()=>finish())
 act(()=>expect(registerBack.mock.lastCall![0]()).toBe(true))
 expect(onLogin).toHaveBeenCalledOnce()
})

it('keeps the original code usable when a resend is rate limited',async()=>{
 vi.useFakeTimers()
 const {api,request}=setup()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'})))
 fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:'123456'}})
 act(()=>vi.advanceTimersByTime(60000))
 request.mockRejectedValueOnce(new ApiError(429,'RATE_LIMITED','wait',[],'',12))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 다시 받기'})))
 expect(screen.getByLabelText('인증번호')).toHaveValue('123456')
 expect(screen.getByRole('alert')).toHaveTextContent('요청이 많아요')
 expect(screen.getByRole('button',{name:'12초 후 다시 받기'})).toBeDisabled()
 vi.mocked(api.confirm).mockResolvedValue({verificationToken:'a'.repeat(43),expiresAt:sent().expiresAt})
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(api.confirm).toHaveBeenCalledWith({email:'person@example.com',challengeId:sent().challengeId,code:'123456'})
 expect(screen.queryByRole('alert')).toBeNull()
})
