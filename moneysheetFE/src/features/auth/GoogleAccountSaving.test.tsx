import {act,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {AuthProvider,useAuth} from './AuthProvider'
import {readAccounts} from './googleAccounts'
import type {AuthApi} from './authApi'
const google=vi.hoisted(()=>({methods:vi.fn()}))
vi.mock('./googleApi',()=>({googleApi:google}))
const profile={id:'A',email:'a@example.com',nickname:'User A'}
function Probe(){const auth=useAuth();return <p>{auth.profile?.nickname??'loading'}</p>}
beforeEach(()=>{vi.clearAllMocks();localStorage.clear();sessionStorage.clear()})
afterEach(()=>{localStorage.clear();sessionStorage.clear()})
function start(){const api={me:vi.fn().mockResolvedValue(profile),resetCsrf:vi.fn(),onUnauthorized:vi.fn(()=>()=>{})} as unknown as AuthApi;render(<AuthProvider api={api}><Probe/></AuthProvider>)}
it('never combines one profile with a different server user Google email',async()=>{
 google.methods.mockResolvedValue({userId:'B',googleLinked:true,googleEmail:'b@gmail.com'});start();await screen.findByText('User A');await waitFor(()=>expect(google.methods).toHaveBeenCalledOnce());expect(readAccounts()).toEqual([])
})
it('saves a matching verified user and skips older responses without an identifier',async()=>{
 google.methods.mockResolvedValue({userId:'A',googleLinked:true,googleEmail:'a@gmail.com'});start();await waitFor(()=>expect(readAccounts()).toEqual([{id:'A',nickname:'User A',email:'a@gmail.com'}]))
})
it('does not save an in-flight result after unmount',async()=>{
 let finish!:(value:unknown)=>void;google.methods.mockReturnValue(new Promise(done=>{finish=done}));const api={me:vi.fn().mockResolvedValue(profile),resetCsrf:vi.fn(),onUnauthorized:vi.fn(()=>()=>{})} as unknown as AuthApi
 const view=render(<AuthProvider api={api}><Probe/></AuthProvider>);await screen.findByText('User A');view.unmount();await act(async()=>finish({userId:'A',googleLinked:true,googleEmail:'a@gmail.com'}));expect(readAccounts()).toEqual([])
})

it('skips saving a legacy methods response without an account identifier',async()=>{
 google.methods.mockResolvedValue({googleLinked:true,googleEmail:'a@gmail.com'});start();await screen.findByText('User A');await waitFor(()=>expect(google.methods).toHaveBeenCalledOnce());expect(readAccounts()).toEqual([])
})
