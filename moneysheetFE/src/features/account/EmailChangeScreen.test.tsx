import {act,fireEvent,render,screen} from '@testing-library/react'
import {beforeEach,expect,it,vi} from 'vitest'
import type {EmailChangeApi} from './emailChangeApi'
import {ApiError} from '../../api/httpClient'
import EmailChangeScreen from './EmailChangeScreen'
const state=vi.hoisted(()=>({methods:vi.fn(),status:vi.fn(),request:vi.fn()}))
vi.mock('../auth/AuthProvider',()=>({authErrorMessage:(e:unknown)=>e instanceof Error?e.message:'오류',useAuth:()=>({sessionKey:'session-1',profile:{id:'1',email:'old@example.com'}})}))
beforeEach(()=>{state.request.mockReset()})
vi.mock('./emailChangeApi',()=>({emailChangeApi:{request:state.request}}))
vi.mock('../auth/googleApi',()=>({googleApi:state}))
it('shows the address and password flow, permits editing and returns without submission',async()=>{
 state.status.mockResolvedValue({enabled:false})
 const back=vi.fn()
 render(<EmailChangeScreen onBack={back}/>)
 expect(await screen.findByText(/현재 비밀번호로/)).toBeInTheDocument()
 expect(screen.getByText('old@example.com')).toBeInTheDocument()
 fireEvent.change(screen.getByRole('textbox',{name:'새 이메일 주소'}),{target:{value:'new@example.com'}})
 expect(screen.getByRole('textbox')).toHaveValue('new@example.com')
 expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled()
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(back).toHaveBeenCalledOnce()
})
it('retries failed methods lookup and shows the Google-only route',async()=>{
 state.status.mockRejectedValueOnce(new Error()).mockResolvedValue({enabled:true})
 state.methods.mockResolvedValue({userId:'1',passwordEnabled:false})
 render(<EmailChangeScreen onBack={()=>{}}/>)
 expect(await screen.findByRole('alert')).toHaveTextContent('로그인 방법을 확인하지 못했어요.')
 fireEvent.click(screen.getByRole('button',{name:'다시 시도'}))
 expect(await screen.findByText(/연결된 Google 계정으로/)).toBeInTheDocument()
 expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

async function enter(){
 state.status.mockResolvedValue({enabled:false})
 render(<EmailChangeScreen onBack={()=>{}}/>)
 await screen.findByLabelText('현재 비밀번호')
 fireEvent.change(screen.getByRole('textbox',{name:'새 이메일 주소'}),{target:{value:' NEW@example.com '}})
 fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:' current '}})
}
const sent={challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60}
it('sends normalized email and unchanged password once, disables editing and advances after success',async()=>{
 let finish!:(value:typeof sent)=>void
 state.request.mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 await enter()
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 expect(screen.getByLabelText('현재 비밀번호')).toBeDisabled()
 fireEvent.submit(screen.getByLabelText('현재 비밀번호').closest('form')!)
 expect(state.request).toHaveBeenCalledTimes(1)
 expect(state.request).toHaveBeenCalledWith({newEmail:'new@example.com',currentPassword:' current '})
 await act(async()=>finish(sent))
 expect(screen.getByRole('heading',{name:'인증번호를 보냈어요.'})).toHaveFocus()
 expect(screen.queryByLabelText('현재 비밀번호')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(screen.getByRole('textbox',{name:'새 이메일 주소'})).toHaveValue('new@example.com')
 expect(screen.getByLabelText('현재 비밀번호')).toHaveValue('')
 expect(screen.getByRole('button',{name:/초 후 다시 시도/})).toBeDisabled()
})
it('keeps email and password after failure and allows an explicit retry',async()=>{
 state.request.mockRejectedValueOnce(new ApiError(401,'INVALID_CREDENTIALS','bad')).mockResolvedValueOnce(sent)
 await enter()
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 expect(await screen.findByRole('alert')).toHaveTextContent('현재 비밀번호를 확인해 주세요.')
 expect(screen.getByLabelText('현재 비밀번호')).toHaveValue(' current ')
 expect(screen.getByRole('textbox',{name:'새 이메일 주소'})).toHaveValue('NEW@example.com')
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 await screen.findByRole('heading',{name:'인증번호를 보냈어요.'})
})
it('blocks invalid or unchanged addresses and out-of-range passwords',async()=>{
 await enter()
 const email=screen.getByRole('textbox',{name:'새 이메일 주소'}),password=screen.getByLabelText('현재 비밀번호')
 for(const value of ['bad',' OLD@example.com ']){
  fireEvent.change(email,{target:{value}})
  expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled()
 }
 fireEvent.change(email,{target:{value:'valid@example.com'}})
 for(const value of ['','a'.repeat(129)]){
  fireEvent.change(password,{target:{value}})
  expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled()
 }
 fireEvent.change(password,{target:{value:'😀'.repeat(128)}})
 expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeEnabled()
})
it('respects server retry time after rate limiting without losing input',async()=>{
 state.request.mockRejectedValue(new ApiError(429,'RATE_LIMITED','잠시 후 다시 시도',[], '',60))
 await enter()
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 await screen.findByRole('alert')
 expect(screen.getByRole('button',{name:/초 후 다시 시도/})).toBeDisabled()
 expect(screen.getByLabelText('현재 비밀번호')).toHaveValue(' current ')
})
it('ignores a response after leaving the screen',async()=>{
 let finish!:(value:typeof sent)=>void
 state.request.mockImplementation(()=>new Promise(resolve=>{finish=resolve}))
 state.status.mockResolvedValue({enabled:false})
 const view=render(<EmailChangeScreen onBack={()=>{}}/>)
 await screen.findByLabelText('현재 비밀번호')
 fireEvent.change(screen.getByRole('textbox',{name:'새 이메일 주소'}),{target:{value:'new@example.com'}})
 fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'current'}})
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 view.unmount()
 await act(async()=>finish(sent))
 expect(screen.queryByRole('heading',{name:'인증번호를 보냈어요.'})).not.toBeInTheDocument()
})

it('discards a verified proof when editing the email and requires a new challenge',async()=>{
 const confirm=vi.fn().mockResolvedValue({verificationToken:'a'.repeat(43),expiresAt:sent.expiresAt})
 state.request.mockResolvedValue(sent)
 state.status.mockResolvedValue({enabled:false})
 render(<EmailChangeScreen onBack={()=>{}} api={{request:state.request,confirm,change:vi.fn()} as EmailChangeApi}/>)
 await screen.findByLabelText('현재 비밀번호')
 fireEvent.change(screen.getByRole('textbox',{name:'새 이메일 주소'}),{target:{value:'new@example.com'}})
 fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'current'}})
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 await screen.findByLabelText('인증번호')
 fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:'001234'}})
 fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}))
 await screen.findByRole('heading',{name:'이메일 인증을 마쳤어요.'})
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(screen.getByLabelText('현재 비밀번호')).toHaveValue('')
 expect(screen.queryByRole('heading',{name:'이메일 인증을 마쳤어요.'})).not.toBeInTheDocument()
 fireEvent.change(screen.getByRole('textbox',{name:'새 이메일 주소'}),{target:{value:'other@example.com'}})
 expect(screen.getByRole('button',{name:/초 후 다시 시도/})).toBeDisabled()
})
