import {act,fireEvent,render,screen,waitFor,within} from '@testing-library/react'
import {beforeEach,expect,it,vi} from 'vitest'
import {useEffect} from 'react'
import {mockDialog} from '../../test/mockDialog'
import AccountManagement from './AccountManagement'
import MyAccountMenu from './MyAccountMenu'
import EmailChangeScreen from './EmailChangeScreen'

const state=vi.hoisted(()=>({profile:{id:'1',email:'demo@example.com'},sessionKey:'one',validationRevision:0,busy:false,deleteAccount:vi.fn(),changePassword:vi.fn(),retry:vi.fn(),logout:vi.fn(),logoutAll:vi.fn()}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>state,authErrorMessage:(error:unknown)=>error instanceof Error?error.message:'failed'}))
vi.mock('../auth/googleApi',()=>({googleApi:{status:vi.fn(async()=>({enabled:false})),methods:vi.fn()}}))
vi.mock('./GoogleAccountPanel',()=>({default:({onPasswordEnabled}:{onPasswordEnabled:(v:boolean)=>void})=>{
 useEffect(()=>onPasswordEnabled(true),[onPasswordEnabled]);return <p>Google 연결 정보</p>
}}))
mockDialog()
let allowed=false,failed=false
beforeEach(()=>{
 allowed=false;failed=false
 state.profile={id:'1',email:'demo@example.com'};state.sessionKey='one';state.validationRevision=0
 state.deleteAccount.mockReset();state.changePassword.mockReset()
 vi.stubGlobal('fetch',vi.fn(async()=>{
  if(failed)return new Response(JSON.stringify({code:'INTERNAL_ERROR',message:'failed'}),{status:500})
  return new Response(JSON.stringify({userId:state.profile.id,changesAllowed:allowed,reason:allowed?null:'DEMO_ACCOUNT_PROTECTED'}))
 }))
})
it('blocks password and email edits for the protected owner and leaves Google information visible',async()=>{
 render(<AccountManagement/>)
 expect(screen.getByRole('button',{name:/이메일 주소 변경/})).toBeDisabled()
 expect(await screen.findByText('시연 계정')).toBeVisible()
 expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeDisabled()
 expect(screen.getByText('Google 연결 정보')).toBeVisible()
 expect(screen.queryByRole('button',{name:'설정 다시 확인'})).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(state.changePassword).not.toHaveBeenCalled()
})
it('keeps logout available while protected deletion remains disabled',async()=>{
 render(<MyAccountMenu/>)
 await waitFor(()=>expect(vi.mocked(fetch)).toHaveBeenCalled())
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}))
 expect(await screen.findByText('시연 계정')).toBeVisible()
 expect(screen.getByRole('menuitem',{name:'로그아웃'})).toBeEnabled()
 expect(screen.getByRole('menuitem',{name:'모든 기기에서 로그아웃'})).toBeEnabled()
 expect(screen.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'})).toBeDisabled()
 const all=screen.getByRole('menuitem',{name:'모든 기기에서 로그아웃'});all.focus();fireEvent.keyDown(all,{key:'ArrowDown'})
 expect(screen.getByRole('menuitem',{name:/^로그아웃$/})).toHaveFocus()
 expect(state.deleteAccount).not.toHaveBeenCalled()
})
it('offers retry without treating a failed policy request as permission',async()=>{
 failed=true;render(<AccountManagement/>)
 expect(await screen.findByRole('alert')).toHaveTextContent('계정 보호 상태를 확인하지 못했어요.')
 expect(screen.getByRole('button',{name:/이메일 주소 변경/})).toBeDisabled()
 failed=false;allowed=true;fireEvent.click(screen.getByRole('button',{name:'다시 확인'}))
 await waitFor(()=>expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled())
 expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
it('refreshes protection only after successful authentication validation',async()=>{
 const view=render(<AccountManagement/>)
 await screen.findByText('시연 계정')
 allowed=true;state.validationRevision++;view.rerender(<AccountManagement/>)
 await waitFor(()=>expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled())
 expect(screen.queryByText('시연 계정')).not.toBeInTheDocument()
})
it('closes an existing password dialog after verified protection changes',async()=>{
 allowed=true;const view=render(<AccountManagement/>)
 await waitFor(()=>expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled())
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}))
 expect(screen.getByRole('dialog')).toBeVisible()
 allowed=false;state.validationRevision++;view.rerender(<AccountManagement/>)
 await screen.findByText('시연 계정')
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 allowed=true;state.validationRevision++;view.rerender(<AccountManagement/>)
 await waitFor(()=>expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled())
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('guards a direct email-change screen without showing a send form',async()=>{
 render(<EmailChangeScreen onBack={vi.fn()}/>)
 await screen.findByText('시연 계정')
 expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'인증번호 받기'})).not.toBeInTheDocument()
})
it('ignores a delayed policy response from the previous account',async()=>{
 let finish!:(value:Response)=>void
 vi.stubGlobal('fetch',vi.fn().mockImplementationOnce(()=>new Promise<Response>(resolve=>{finish=resolve})).mockResolvedValue(new Response(JSON.stringify({userId:'2',changesAllowed:false,reason:'DEMO_ACCOUNT_PROTECTED'}))))
 const view=render(<AccountManagement/>)
 state.profile={id:'2',email:'next@example.com'};state.sessionKey='two';view.rerender(<AccountManagement/>)
 await screen.findByText('시연 계정')
 await act(async()=>finish(new Response(JSON.stringify({userId:'1',changesAllowed:true,reason:null}))))
 expect(screen.getByRole('button',{name:/이메일 주소 변경/})).toBeDisabled()
})

it('does not independently query policy on focus or visibility before authentication succeeds',async()=>{
 const view=render(<AccountManagement/>)
 await screen.findByText('시연 계정');const count=vi.mocked(fetch).mock.calls.length
 fireEvent(window,new Event('focus'));fireEvent(document,new Event('visibilitychange'))
 await act(async()=>{})
 expect(fetch).toHaveBeenCalledTimes(count)
 state.validationRevision++;view.rerender(<AccountManagement/>)
 await waitFor(()=>expect(fetch).toHaveBeenCalledTimes(count+1))
})
it('preserves a password dialog and its values on temporary lookup failure but blocks submission',async()=>{
 allowed=true;const view=render(<AccountManagement/>)
 fireEvent.click(await screen.findByRole('button',{name:'비밀번호 변경'}))
 await waitFor(()=>expect(screen.getByRole('dialog')).toBeVisible())
 fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'old password'}})
 fireEvent.change(screen.getByLabelText('새 비밀번호'),{target:{value:'new password'}})
 fireEvent.change(screen.getByLabelText('새 비밀번호 확인'),{target:{value:'new password'}})
 failed=true;state.validationRevision++;view.rerender(<AccountManagement/>)
 const dialog=screen.getByRole('dialog')
 await waitFor(()=>expect(within(dialog).getByRole('alert')).toBeVisible())
 expect(screen.getByLabelText('현재 비밀번호')).toHaveValue('old password')
 expect(screen.getByLabelText('새 비밀번호')).toHaveValue('new password')
 expect(within(dialog).getByRole('button',{name:'비밀번호 변경하기'})).toBeDisabled()
 fireEvent.submit(within(dialog).getByRole('button',{name:'비밀번호 변경하기'}).closest('form')!)
 expect(state.changePassword).not.toHaveBeenCalled()
 failed=false;fireEvent.click(within(dialog).getByRole('button',{name:'다시 확인'}))
 await waitFor(()=>expect(within(dialog).getByRole('button',{name:'비밀번호 변경하기'})).toBeEnabled())
 expect(screen.getByLabelText('새 비밀번호 확인')).toHaveValue('new password')
})

it('preserves email verification and pending results across a temporary policy failure',async()=>{
 allowed=true
 const expiresAt=new Date(Date.now()+600000).toISOString()
 let sent!:(value:{challengeId:string;expiresAt:string;resendAfterSeconds:number})=>void
 let verified!:(value:{verificationToken:string;expiresAt:string})=>void
 const api={request:vi.fn(()=>new Promise<{challengeId:string;expiresAt:string;resendAfterSeconds:number}>(resolve=>{sent=resolve})),confirm:vi.fn(()=>new Promise<{verificationToken:string;expiresAt:string}>(resolve=>{verified=resolve})),change:vi.fn()}
 const view=render(<EmailChangeScreen onBack={vi.fn()} api={api}/>)
 await waitFor(()=>expect(screen.getByLabelText('새 이메일 주소')).toBeEnabled())
 fireEvent.change(screen.getByLabelText('새 이메일 주소'),{target:{value:'new@example.com'}})
 fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'fixture password'}})
 fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}))
 expect(api.request).toHaveBeenCalledOnce()
 failed=true;state.validationRevision++;view.rerender(<EmailChangeScreen onBack={vi.fn()} api={api}/>)
 await screen.findByRole('alert')
 await act(async()=>sent({challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt,resendAfterSeconds:60}))
 expect(screen.getByRole('heading',{name:'인증번호를 보냈어요.'})).toBeVisible()
 expect(screen.getByLabelText('인증번호')).toBeDisabled()
 failed=false;fireEvent.click(screen.getByRole('button',{name:'다시 확인'}))
 await waitFor(()=>expect(screen.getByLabelText('인증번호')).toBeEnabled())
 fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:'001234'}})
 failed=true;state.validationRevision++;view.rerender(<EmailChangeScreen onBack={vi.fn()} api={api}/>)
 await screen.findByRole('alert')
 expect(screen.getByLabelText('인증번호')).toHaveValue('001234')
 expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeDisabled()
 failed=false;fireEvent.click(screen.getByRole('button',{name:'다시 확인'}))
 await waitFor(()=>expect(screen.getByRole('button',{name:'인증번호 확인'})).toBeEnabled())
 fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}))
 failed=true;state.validationRevision++;view.rerender(<EmailChangeScreen onBack={vi.fn()} api={api}/>)
 await screen.findByRole('alert')
 await act(async()=>verified({verificationToken:'a'.repeat(43),expiresAt}))
 expect(screen.getByRole('heading',{name:'이메일 인증을 마쳤어요.'})).toBeVisible()
 expect(screen.getByRole('button',{name:'이메일 변경'})).toBeDisabled()
 expect(api.confirm).toHaveBeenCalledWith({challengeId:'12345678-1234-1234-1234-123456789abc',code:'001234'})
})
