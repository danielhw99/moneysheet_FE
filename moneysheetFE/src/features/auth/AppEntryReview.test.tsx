import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,expect,it,vi} from 'vitest'
import {AuthProvider,useAuth} from './AuthProvider'
import type {AuthApi} from './authApi'
import {ApiError} from '../../api/httpClient'

const profile={id:'1',email:'entry@example.com',nickname:'Entry'}
const unauthorized=()=>new ApiError(401,'UNAUTHENTICATED','expired')
const visibilityDescriptor=Object.getOwnPropertyDescriptor(document,'visibilityState')
afterEach(()=>{if(visibilityDescriptor)Object.defineProperty(document,'visibilityState',visibilityDescriptor);else Reflect.deleteProperty(document,'visibilityState')})
function visible(value:'hidden'|'visible'){Object.defineProperty(document,'visibilityState',{configurable:true,value});fireEvent(document,new Event('visibilitychange'))}
function deferred<T>(){let resolve!:(value:T)=>void;let reject!:(error:unknown)=>void;const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no});return {promise,resolve,reject}}
function fixture():AuthApi{return {me:vi.fn().mockResolvedValue(profile),restoreSession:vi.fn().mockRejectedValue(unauthorized()),signup:vi.fn(),login:vi.fn(),logoutAll:vi.fn().mockResolvedValue(undefined),logout:vi.fn(),requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn(),updateProfile:vi.fn(),uploadAvatar:vi.fn(),deleteAvatar:vi.fn(),changePassword:vi.fn(),deleteAccount:vi.fn(),resetCsrf:vi.fn(),onUnauthorized:vi.fn(()=>()=>{})}}
function Probe(){
 const auth=useAuth()
 return <><p>{auth.profile?.nickname??'anonymous'}</p><p role="status">{auth.initializing?'loading':'ready'}</p>
 <button onClick={()=>void auth.updateProfile({nickname:'Saved'}).catch(()=>{})}>profile</button>
 <button onClick={()=>void auth.uploadAvatar(new File(['image'],'photo.png',{type:'image/png'})).catch(()=>{})}>upload</button>
 <button onClick={()=>void auth.deleteAvatar().catch(()=>{})}>remove</button>
 <button onClick={()=>void auth.logout().catch(()=>{})}>logout</button>
 <button onClick={()=>void auth.deleteAccount({currentPassword:'password'}).catch(()=>{})}>delete</button>
 <button onClick={()=>void auth.changePassword({currentPassword:'password',newPassword:'new password'}).catch(()=>{})}>password</button></>
}
it.each([true,false])('queues a visible entry before hidden bootstrap accepts a profile: authenticated=%s',async authenticated=>{
 visible('hidden');const api=fixture(),pending=deferred<typeof profile>()
 vi.mocked(api.me).mockReturnValueOnce(pending.promise)
 render(<AuthProvider api={api}><Probe/></AuthProvider>);await waitFor(()=>expect(api.me).toHaveBeenCalledOnce())
 expect(api.me).toHaveBeenLastCalledWith({entry:false});visible('visible');expect(api.me).toHaveBeenCalledOnce()
 await act(async()=>{if(authenticated)pending.resolve(profile);else pending.reject(unauthorized())})
 await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('ready'))
 if(authenticated){await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(2));expect(api.me).toHaveBeenLastCalledWith({entry:true})}
 else{expect(api.me).toHaveBeenCalledOnce();expect(api.restoreSession).toHaveBeenCalledWith(false);expect(screen.getByText('anonymous')).toBeVisible()}
})
it('does not queue a duplicate while bootstrap is already an entry',async()=>{
 visible('visible');const api=fixture(),pending=deferred<typeof profile>();vi.mocked(api.me).mockReturnValueOnce(pending.promise)
 render(<AuthProvider api={api}><Probe/></AuthProvider>);visible('hidden');visible('visible')
 await act(async()=>pending.resolve(profile));await screen.findByText('Entry');expect(api.me).toHaveBeenCalledOnce()
})
it.each(['profile','upload','remove'] as const)('defers reentry until the same-account %s save completes',async operation=>{
 visible('visible');const api=fixture(),pending=deferred<typeof profile>()
 vi.mocked(operation==='profile'?api.updateProfile:operation==='upload'?api.uploadAvatar:api.deleteAvatar).mockReturnValue(pending.promise)
 render(<AuthProvider api={api}><Probe/></AuthProvider>);await screen.findByText('Entry');fireEvent.click(screen.getByRole('button',{name:operation}))
 visible('hidden');visible('visible');expect(api.me).toHaveBeenCalledOnce()
 await act(async()=>pending.resolve({...profile,nickname:'Saved'}))
 await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(2));expect(api.me).toHaveBeenLastCalledWith({entry:true})
})
it('retains an already queued entry and prevents a running check consuming it during a profile save',async()=>{
 visible('visible');const api=fixture(),checking=deferred<typeof profile>(),saving=deferred<typeof profile>()
 vi.mocked(api.me).mockResolvedValueOnce(profile).mockReturnValueOnce(checking.promise).mockResolvedValue({...profile,nickname:'Saved'})
 vi.mocked(api.updateProfile).mockReturnValue(saving.promise)
 render(<AuthProvider api={api}><Probe/></AuthProvider>);await screen.findByText('Entry');fireEvent(window,new Event('focus'))
 visible('hidden');visible('visible');fireEvent.click(screen.getByRole('button',{name:'profile'}))
 await act(async()=>checking.resolve(profile));expect(api.me).toHaveBeenCalledTimes(2)
 await act(async()=>saving.resolve({...profile,nickname:'Saved'}))
 await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(3));expect(api.me).toHaveBeenLastCalledWith({entry:true});expect(screen.getByText('Saved')).toBeVisible()
})
it('does not let a delayed pre-save check replace the saved profile or duplicate queued entry',async()=>{
 visible('visible');const api=fixture(),checking=deferred<typeof profile>(),saving=deferred<typeof profile>()
 vi.mocked(api.me).mockResolvedValueOnce(profile).mockReturnValueOnce(checking.promise).mockResolvedValue({...profile,nickname:'Saved'})
 vi.mocked(api.updateProfile).mockReturnValue(saving.promise)
 render(<AuthProvider api={api}><Probe/></AuthProvider>);await screen.findByText('Entry');fireEvent(window,new Event('focus'))
 fireEvent.click(screen.getByRole('button',{name:'profile'}));visible('hidden');visible('visible')
 await act(async()=>saving.resolve({...profile,nickname:'Saved'}));expect(screen.getByText('Saved')).toBeVisible()
 await act(async()=>checking.resolve(profile));await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(3))
 expect(screen.getByText('Saved')).toBeVisible();expect(api.me).toHaveBeenLastCalledWith({entry:true})
})
it.each(['logout','delete','password'] as const)('discards entry during session-ending %s',async operation=>{
 visible('visible');const api=fixture(),pending=deferred<void>()
 vi.mocked(operation==='logout'?api.logout:operation==='delete'?api.deleteAccount:api.changePassword).mockReturnValue(pending.promise)
 render(<AuthProvider api={api}><Probe/></AuthProvider>);await screen.findByText('Entry');fireEvent.click(screen.getByRole('button',{name:operation}))
 visible('hidden');visible('visible');await act(async()=>pending.resolve())
 expect(screen.getByText('anonymous')).toBeVisible();expect(api.me).toHaveBeenCalledOnce()
})
