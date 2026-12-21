import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {ApiError} from '../../api/httpClient'
import EmailChangeVerification from './EmailChangeVerification'
import type {EmailChangeApi} from './emailChangeApi'
const state=vi.hoisted(()=>({session:'one'}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({profile:{id:'1'},sessionKey:state.session,busy:false}),authErrorMessage:(error:Error)=>error.message}))
const now=new Date('2026-12-22T01:00:00Z')
beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(now);state.session='one'})
afterEach(()=>{vi.useRealTimers()})
function setup(){
 const confirm=vi.fn()
 const api={confirm} as unknown as EmailChangeApi
 const sent={challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:new Date(now.getTime()+600000).toISOString(),resendAfterSeconds:60}
 const onBack=vi.fn(),onVerified=vi.fn()
 const props={email:'new@example.com',sent,retryAt:now.getTime()+60000,api,onBack,onVerified}
 const view=render(<EmailChangeVerification {...props}/>)
 const fill=(value:string)=>fireEvent.change(screen.getByRole('textbox',{name:'인증번호'}),{target:{value}})
 return {confirm,fill,onBack,onVerified,view,props}
}
const proof={verificationToken:'a'.repeat(43),expiresAt:new Date(now.getTime()+600000).toISOString()}
it('submits a six-digit code with its challenge and hands the proof to the parent',async()=>{
 const {fill,confirm,onVerified}=setup()
 confirm.mockResolvedValue(proof);fill('001234')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(confirm).toHaveBeenCalledWith({challengeId:'12345678-1234-1234-1234-123456789abc',code:'001234'})
 expect(onVerified).toHaveBeenCalledWith(proof)
})
it.each(['12345','1234567','１２３４５６','12345a',' 123456'])('blocks invalid code %s',value=>{
 const {fill,confirm}=setup();fill(value)
 expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeDisabled()
 fireEvent.submit(screen.getByRole('textbox').closest('form')!)
 expect(confirm).not.toHaveBeenCalled()
})
it('keeps wrong code and allows explicit correction',async()=>{
 const {fill,confirm,onVerified}=setup()
 confirm.mockRejectedValueOnce(new ApiError(400,'VALIDATION','invalid')).mockResolvedValueOnce(proof)
 fill('111111')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(screen.getByRole('alert')).toHaveTextContent('인증번호가 올바르지 않거나 만료')
 expect(screen.getByRole('textbox')).toHaveValue('111111')
 fill('001234')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(onVerified).toHaveBeenCalledOnce()
})
it('enables resend after the server cooldown and returns for fresh owner verification',()=>{
 const {onBack}=setup()
 expect(screen.getByRole('button',{name:'60초 후 다시 받기'})).toBeDisabled()
 act(()=>vi.advanceTimersByTime(60000))
 fireEvent.click(screen.getByRole('button',{name:'인증번호 다시 받기'}))
 expect(onBack).toHaveBeenCalledOnce()
})
it('expires the code even if the timer has not rerendered yet',()=>{
 const {fill,confirm}=setup();fill('001234')
 vi.setSystemTime(new Date(now.getTime()+600001))
 fireEvent.submit(screen.getByRole('textbox').closest('form')!)
 expect(confirm).not.toHaveBeenCalled()
 act(()=>vi.advanceTimersByTime(1000))
 expect(screen.getByText(/인증 시간이 만료됐어요/)).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeDisabled()
})
it('blocks duplicate submissions and navigation while confirming',async()=>{
 const {fill,confirm,onBack}=setup()
 confirm.mockReturnValue(new Promise(()=>{}));fill('001234')
 fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}))
 fireEvent.submit(screen.getByRole('textbox').closest('form')!)
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(confirm).toHaveBeenCalledOnce();expect(onBack).not.toHaveBeenCalled()
 expect(screen.getByRole('textbox')).toBeDisabled()
})
it('ignores an old session response',async()=>{
 const {fill,confirm,onVerified,view,props}=setup()
 let finish!:(value:typeof proof)=>void
 confirm.mockReturnValue(new Promise(resolve=>{finish=resolve}));fill('001234')
 fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}))
 state.session='two';view.rerender(<EmailChangeVerification {...props}/>)
 await act(async()=>finish(proof))
 expect(onVerified).not.toHaveBeenCalled()
})
it('rejects an already-expired proof response',async()=>{
 const {fill,confirm,onVerified}=setup()
 confirm.mockResolvedValue({...proof,expiresAt:now.toISOString()});fill('001234')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(screen.getByRole('alert')).toHaveTextContent('인증 시간이 만료')
 expect(onVerified).not.toHaveBeenCalled()
})
it('honors rate limiting without clearing the code',async()=>{
 const {fill,confirm}=setup()
 confirm.mockRejectedValue(new ApiError(429,'RATE_LIMITED','다시 시도',[], '',60));fill('001234')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'})))
 expect(screen.getByRole('button',{name:'60초 후 다시 시도'})).toBeDisabled()
 expect(screen.getByRole('textbox')).toHaveValue('001234')
 act(()=>vi.advanceTimersByTime(60000))
 expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeEnabled()
})
