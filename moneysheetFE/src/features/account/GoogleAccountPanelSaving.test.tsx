import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import GoogleAccountPanel from './GoogleAccountPanel'
import {readAccounts} from '../auth/googleAccounts'
import {mockDialog} from '../../test/mockDialog'
import type {GoogleApi,AuthenticationMethods} from '../auth/googleApi'
const mock=vi.hoisted(()=>({auth:{profile:{id:'A',nickname:'User A',email:'a@example.com'},sessionKey:'session-A',busy:false,retry:vi.fn(),logout:vi.fn(),completeAccountDeletion:vi.fn()},open:vi.fn()}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>mock.auth,authErrorMessage:()=> '인증 실패'}))
vi.mock('../auth/googleLoginPopup',()=>({openGoogleLoginPopup:mock.open}))
mockDialog()
beforeEach(()=>{vi.clearAllMocks();localStorage.clear();sessionStorage.clear();mock.auth.sessionKey='session-A'})
afterEach(()=>{localStorage.clear();sessionStorage.clear()})
for(const scenario of ['session','unmount','different-owner','valid'] as const){
 it(`guards linked account persistence after methods resolves: ${scenario}`,async()=>{
  let finish!:(value:string)=>void,resolve!:(value:AuthenticationMethods)=>void
  mock.open.mockReturnValue({navigate:vi.fn(),cancel:vi.fn(),result:new Promise(done=>{finish=done})})
  const methods=vi.fn().mockResolvedValueOnce({userId:'A',googleLinked:false,passwordEnabled:true,googleEmail:null}).mockImplementationOnce(()=>new Promise(done=>{resolve=done})).mockResolvedValue({userId:'A',googleLinked:true,passwordEnabled:true,googleEmail:'a@gmail.com'})
  const api={status:vi.fn().mockResolvedValue({enabled:true,status:'idle'}),methods,start:vi.fn().mockResolvedValue('/api/v1/auth/google/authorization/google'),cancel:vi.fn().mockResolvedValue(undefined)} as unknown as GoogleApi
  const changed=vi.fn(),view=render(<GoogleAccountPanel api={api} onPasswordEnabled={changed}/>)
  fireEvent.click(await screen.findByRole('button',{name:'Google 계정 연결'}));fireEvent.change(screen.getByLabelText('연결 확인 비밀번호'),{target:{value:'test-password'}});fireEvent.click(screen.getByRole('button',{name:'확인 후 Google로 이동'}));await waitFor(()=>expect(api.start).toHaveBeenCalledOnce());await act(async()=>finish('returned'));await waitFor(()=>expect(methods).toHaveBeenCalledTimes(2))
  if(scenario==='session'){mock.auth.sessionKey='session-B';view.rerender(<GoogleAccountPanel api={api} onPasswordEnabled={changed}/>)}
  if(scenario==='unmount')view.unmount()
  await act(async()=>resolve({userId:scenario==='different-owner'?'B':'A',googleLinked:true,passwordEnabled:true,googleEmail:'a@gmail.com'}))
  if(scenario==='valid')await waitFor(()=>expect(readAccounts()).toEqual([{id:'A',nickname:'User A',email:'a@gmail.com'}]))
  else expect(readAccounts()).toEqual([])
 })
}
