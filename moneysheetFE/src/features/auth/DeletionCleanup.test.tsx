import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {it,expect,vi} from 'vitest'
import {AuthProvider,useAuth} from './AuthProvider'
import type {AuthApi} from './authApi'
import {saveAccount,readAccounts} from './googleAccounts'
vi.mock('./googleApi',()=>({googleApi:{methods:vi.fn().mockRejectedValue(new Error('unused'))}}))
const owner={id:'delete-a',nickname:'A',email:'a@example.com'}
function Probe(){
 const auth=useAuth()
 return <><span>{auth.profile?.id??'anonymous'}</span><span>{auth.notice}</span>
 <button onClick={()=>void auth.deleteAccount({expectedUserId:owner.id}).catch(()=>{})}>delete</button></>
}
function fixture(){
 let expired=()=>{}
 const api:AuthApi={me:vi.fn().mockResolvedValue(owner),restoreSession:vi.fn(),login:vi.fn(),signup:vi.fn(),logout:vi.fn(),logoutAll:vi.fn(),deleteAccount:vi.fn(),updateProfile:vi.fn(),uploadAvatar:vi.fn(),deleteAvatar:vi.fn(),changePassword:vi.fn(),requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn(),resetCsrf:vi.fn(),onUnauthorized:vi.fn(listener=>{expired=listener;return()=>{}})}
 return {api,expire:()=>expired()}
}
it('cleans the deleted account after a concurrent 401 has already cleared its session',async()=>{
 const {api,expire}=fixture()
 let finish!:()=>void
 vi.mocked(api.deleteAccount).mockReturnValue(new Promise(resolve=>{finish=resolve}))
 localStorage.setItem('moneysheet:onboarding:v1:'+owner.id,'done')
 localStorage.setItem('moneysheet:onboarding:v1:other-b','done')
 saveAccount(owner);saveAccount({id:'other-b',nickname:'B',email:'b@example.com'})
 render(<AuthProvider api={api}><Probe/></AuthProvider>)
 await screen.findByText(owner.id)
 fireEvent.click(screen.getByText('delete'))
 act(expire)
 expect(screen.getByText('anonymous')).toBeVisible()
 await act(async()=>finish())
 expect(readAccounts().some(value=>value.id===owner.id)).toBe(false)
 expect(readAccounts().some(value=>value.id==='other-b')).toBe(true)
 expect(localStorage.getItem('moneysheet:onboarding:v1:'+owner.id)).toBeNull()
 expect(localStorage.getItem('moneysheet:onboarding:v1:other-b')).toBe('done')
 expect(screen.getByText('회원 탈퇴가 완료됐어요.')).toBeVisible()
})
it('retains the saved account and onboarding when deletion fails',async()=>{
 const {api}=fixture()
 vi.mocked(api.deleteAccount).mockRejectedValue(new Error('offline'))
 saveAccount(owner);localStorage.setItem('moneysheet:onboarding:v1:'+owner.id,'done')
 render(<AuthProvider api={api}><Probe/></AuthProvider>)
 await screen.findByText(owner.id);fireEvent.click(screen.getByText('delete'))
 await waitFor(()=>expect(api.deleteAccount).toHaveBeenCalledOnce())
 await act(async()=>{})
 expect(readAccounts().some(value=>value.id===owner.id)).toBe(true)
 expect(localStorage.getItem('moneysheet:onboarding:v1:'+owner.id)).toBe('done')
})
