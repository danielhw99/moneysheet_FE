import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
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
it('refreshes a protected account after its administrator allows changes',async()=>{
 render(<AccountManagement/>)
 await screen.findByText('시연 계정')
 allowed=true;fireEvent(window,new Event('focus'))
 await waitFor(()=>expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled())
 expect(screen.queryByText('시연 계정')).not.toBeInTheDocument()
})
it('closes an existing password dialog after protection changes on focus',async()=>{
 allowed=true;render(<AccountManagement/>)
 await waitFor(()=>expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled())
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}))
 expect(screen.getByRole('dialog')).toBeVisible()
 allowed=false;fireEvent(window,new Event('focus'))
 await screen.findByText('시연 계정')
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 allowed=true;fireEvent(window,new Event('focus'))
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
