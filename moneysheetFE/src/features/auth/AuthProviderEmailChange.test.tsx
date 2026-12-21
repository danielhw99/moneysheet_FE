import {act,render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {AuthProvider,useAuth} from './AuthProvider'
import type {AuthApi} from './authApi'
import {ApiError} from '../../api/httpClient'
import {EmailChangeNotSentError,type EmailChangeApi} from '../account/emailChangeApi'
vi.mock('./googleApi',()=>({googleApi:{methods:vi.fn().mockRejectedValue(new Error())}}))
const profile={id:'1',email:'old@example.com',nickname:'Name'}
const input={newEmail:'new@example.com',verificationToken:'a'.repeat(43)}
let auth:ReturnType<typeof useAuth>
function Probe(){auth=useAuth();return <><p>{auth.profile?.email??'signed out'}</p><p>{auth.notice}</p></>}
async function setup(){
 let unauthorized=()=>{}
 const a={me:vi.fn().mockResolvedValue(profile),resetCsrf:vi.fn(),onUnauthorized:vi.fn((callback:()=>void)=>{unauthorized=callback;return ()=>{}}),login:vi.fn().mockResolvedValue({...profile,id:'2',email:'other@example.com'})} as unknown as AuthApi
 const change=vi.fn().mockResolvedValue(undefined),emailApi={change} as unknown as EmailChangeApi
 render(<AuthProvider api={a} emailApi={emailApi}><Probe/></AuthProvider>)
 await screen.findByText(profile.email)
 return {a,change,unauthorized:()=>unauthorized()}
}
it('ends local authentication after success without an additional logout request',async()=>{
 const {a,change}=await setup()
 await act(async()=>auth.changeEmail(input,'1'))
 expect(change).toHaveBeenCalledWith(input)
 expect(screen.getByText('signed out')).toBeInTheDocument()
 expect(screen.getByText(/이메일 주소가 변경됐어요/)).toBeInTheDocument()
 expect(a.resetCsrf).toHaveBeenCalled()
})
it('permits retry when the final request was never sent',async()=>{
 const {change}=await setup()
 change.mockRejectedValueOnce(new EmailChangeNotSentError(new ApiError(0,'NETWORK','offline')))
 await act(async()=>{await expect(auth.changeEmail(input,'1')).rejects.toBeInstanceOf(EmailChangeNotSentError)})
 expect(screen.getByText(profile.email)).toBeInTheDocument()
 await act(async()=>auth.changeEmail(input,'1'))
 expect(change).toHaveBeenCalledTimes(2)
})
it.each([400,403,409,429])('retains the session for a definite %i rejection',async status=>{
 const {change}=await setup()
 change.mockRejectedValue(new ApiError(status,'VALIDATION','invalid'))
 await act(async()=>{await expect(auth.changeEmail(input,'1')).rejects.toMatchObject({status})})
 expect(screen.getByText(profile.email)).toBeInTheDocument()
})
it.each([0,500])('ends locally with an uncertain-result notice for status %i',async status=>{
 const {change}=await setup()
 change.mockRejectedValue(new ApiError(status,'NETWORK','offline'))
 await act(async()=>{await expect(auth.changeEmail(input,'1')).rejects.toMatchObject({status})})
 expect(screen.getByText('signed out')).toBeInTheDocument()
 expect(screen.getByText(/변경 결과를 확인하지 못했어요/)).toBeInTheDocument()
 expect(change).toHaveBeenCalledOnce()
})
it('keeps the success notice when a concurrent 401 arrives before the final response',async()=>{
 const {change,unauthorized}=await setup()
 let finish!:()=>void
 change.mockReturnValue(new Promise<void>(resolve=>{finish=resolve}))
 let work!:Promise<void>
 act(()=>{work=auth.changeEmail(input,'1')})
 act(()=>unauthorized())
 await act(async()=>{finish();await work})
 expect(screen.getByText(/이메일 주소가 변경됐어요/)).toBeInTheDocument()
})
it('rejects a change targeting the previous account after a newer login',async()=>{
 const {change,unauthorized}=await setup()
 let finish!:()=>void
 change.mockReturnValue(new Promise<void>(resolve=>{finish=resolve}))
 let work!:Promise<void>
 act(()=>{work=auth.changeEmail(input,'1')})
 act(()=>unauthorized())
 // A newer accepted session is observed after the old operation completes via retry.
 await act(async()=>{finish();await work})
 await act(async()=>auth.login({email:'other@example.com',password:'current'}))
 expect(screen.getByText('other@example.com')).toBeInTheDocument()
 expect(()=>auth.changeEmail(input,'1')).toThrow('계정이 변경됐어요')
 expect(change).toHaveBeenCalledOnce()
})
