import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {ApiError} from '../../api/httpClient'
import PasswordResetVerification from './PasswordResetVerification'
import type {PasswordResetApi} from './passwordResetApi'
const now=new Date('2026-12-22T12:00:00Z')
beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(now)})
afterEach(()=>vi.useRealTimers())
function setup(){
 const confirm=vi.fn(),onBack=vi.fn(),onResend=vi.fn(),onVerified=vi.fn(),onBusyChange=vi.fn()
 const sent={challengeId:'11111111-1111-4111-8111-111111111111',expiresAt:new Date(now.getTime()+600000).toISOString(),resendAfterSeconds:60}
 const view=render(<PasswordResetVerification email="person@example.com" sent={sent} retryAt={now.getTime()+60000} pending={false} api={{confirm} as unknown as PasswordResetApi} onBusyChange={onBusyChange} onBack={onBack} onResend={onResend} onVerified={onVerified}/>)
 const fill=(code:string)=>fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:code}})
 return {confirm,onBack,onResend,onVerified,onBusyChange,view,fill}
}
const proof={verificationToken:'a'.repeat(43),expiresAt:new Date(now.getTime()+600000).toISOString()}
it('confirms the exact code with the address and challenge',async()=>{
 const {confirm,fill,onVerified}=setup();confirm.mockResolvedValue(proof);fill('001234')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(confirm).toHaveBeenCalledWith({email:'person@example.com',challengeId:'11111111-1111-4111-8111-111111111111',code:'001234'})
 expect(onVerified).toHaveBeenCalledWith(proof)
})
it.each(['12345','1234567','１２３４５６','12345a',' 123456'])('rejects invalid code %s',code=>{
 const {confirm,fill}=setup();fill(code)
 expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeDisabled()
 fireEvent.submit(screen.getByLabelText('인증번호').closest('form')!);expect(confirm).not.toHaveBeenCalled()
})
it('keeps a wrong code for correction',async()=>{
 const {confirm,fill,onVerified}=setup();confirm.mockRejectedValueOnce(new ApiError(400,'VALIDATION','invalid')).mockResolvedValueOnce(proof)
 fill('111111');await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(screen.getByRole('alert')).toHaveTextContent('올바르지 않거나 만료')
 expect(screen.getByLabelText('인증번호')).toHaveValue('111111')
 fill('001234');await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(onVerified).toHaveBeenCalledOnce()
})
it('enables explicit resend after the cooldown and supports address editing',()=>{
 const {onResend,onBack}=setup()
 expect(screen.getByRole('button',{name:'60초 후 다시 받기'})).toBeDisabled()
 act(()=>vi.advanceTimersByTime(60000))
 fireEvent.click(screen.getByRole('button',{name:'인증번호 다시 받기'}));expect(onResend).toHaveBeenCalledOnce()
 fireEvent.click(screen.getByRole('button',{name:'이메일 주소 수정'}));expect(onBack).toHaveBeenCalledOnce()
})
it('blocks an expired code even before the next timer render',()=>{
 const {confirm,fill}=setup();fill('001234');vi.setSystemTime(new Date(now.getTime()+600001))
 fireEvent.submit(screen.getByLabelText('인증번호').closest('form')!);expect(confirm).not.toHaveBeenCalled()
 act(()=>vi.advanceTimersByTime(1000));expect(screen.getByText(/인증 시간이 만료/)).toBeVisible()
 expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeDisabled()
})
it('prevents duplicate confirm and navigation while confirming',async()=>{
 const {confirm,fill,onBack,onResend}=setup();confirm.mockReturnValue(new Promise(()=>{}));fill('001234')
 fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}))
 fireEvent.submit(screen.getByLabelText('인증번호').closest('form')!)
 fireEvent.click(screen.getByRole('button',{name:'이메일 주소 수정'}))
 expect(confirm).toHaveBeenCalledOnce();expect(onBack).not.toHaveBeenCalled();expect(onResend).not.toHaveBeenCalled()
})
it('honors server retry-after without clearing the entered code',async()=>{
 const {confirm,fill}=setup();confirm.mockRejectedValue(new ApiError(429,'RATE_LIMITED','wait',[],'',12));fill('001234')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(screen.getByRole('button',{name:'12초 후 다시 시도'})).toBeDisabled()
 act(()=>vi.advanceTimersByTime(12000));expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeEnabled()
 expect(screen.getByLabelText('인증번호')).toHaveValue('001234')
})
it('discards a late proof after leaving',async()=>{
 const {confirm,fill,onVerified,view,onBusyChange}=setup();let finish!:(value:typeof proof)=>void
 confirm.mockImplementation(()=>new Promise(resolve=>{finish=resolve}));fill('001234')
 fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}));view.unmount()
 await act(async()=>finish(proof));expect(onVerified).not.toHaveBeenCalled();expect(onBusyChange).toHaveBeenLastCalledWith(false)
})
it('does not accept an already-expired proof response',async()=>{
 const {confirm,fill,onVerified}=setup();confirm.mockResolvedValue({...proof,expiresAt:now.toISOString()});fill('001234')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(onVerified).not.toHaveBeenCalled();expect(screen.getByRole('alert')).toHaveTextContent('인증 시간이 만료')
})
