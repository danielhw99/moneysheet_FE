
import {render,screen,fireEvent,waitFor,act} from '@testing-library/react'
import {it,vi,expect} from 'vitest'
import {AuthProvider,useAuth} from './AuthProvider'
import type {AuthApi} from './authApi'
const profile={id:'1',email:'test@example.com',nickname:'User'}
function fixture():AuthApi{return {me:vi.fn().mockResolvedValue(profile),restoreSession:vi.fn(),signup:vi.fn(),login:vi.fn(),logout:vi.fn(),logoutAll:vi.fn(),requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn(),updateProfile:vi.fn(),uploadAvatar:vi.fn(),deleteAvatar:vi.fn(),changePassword:vi.fn(),deleteAccount:vi.fn(),resetCsrf:vi.fn(),onUnauthorized:vi.fn(()=>()=>{})}}
function Probe(){
 const auth=useAuth()
 return <><span>{auth.profile?.email??'anonymous'}</span><button onClick={()=>void auth.logoutAll().catch(()=>{})}>all</button></>
}
it('keeps the profile until success, blocks duplicates and never automatically restores',async()=>{
 const api=fixture();let done!:()=>void
 vi.mocked(api.logoutAll).mockReturnValue(new Promise(resolve=>{done=resolve}))
 render(<AuthProvider api={api}><Probe/></AuthProvider>)
 await screen.findByText(profile.email)
 fireEvent.click(screen.getByText('all'));fireEvent.click(screen.getByText('all'))
 expect(api.logoutAll).toHaveBeenCalledOnce();expect(screen.getByText(profile.email)).toBeInTheDocument()
 await act(async()=>done())
 expect(screen.getByText('anonymous')).toBeInTheDocument()
 expect(api.restoreSession).not.toHaveBeenCalled();expect(api.resetCsrf).toHaveBeenCalled()
})
it('retains the profile on failure and permits an explicit retry',async()=>{
 const api=fixture();vi.mocked(api.logoutAll).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined)
 render(<AuthProvider api={api}><Probe/></AuthProvider>)
 await screen.findByText(profile.email)
 fireEvent.click(screen.getByText('all'));await waitFor(()=>expect(api.logoutAll).toHaveBeenCalledOnce())
 await act(async()=>{})
 expect(screen.getByText(profile.email)).toBeInTheDocument()
 fireEvent.click(screen.getByText('all'));await screen.findByText('anonymous')
 expect(api.logoutAll).toHaveBeenCalledTimes(2);expect(api.restoreSession).not.toHaveBeenCalled()
})
