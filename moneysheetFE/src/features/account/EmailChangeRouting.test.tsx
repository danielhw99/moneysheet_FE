import {act,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import SettingsScreen from './SettingsScreen'
import {isEmailChangeReturn,saveEmailChangeReturn} from './emailChangeReturn'
const state=vi.hoisted(()=>({status:vi.fn()}))
vi.mock('../auth/googleApi',()=>({googleApi:state}))
vi.mock('./AccountManagement',()=>({default:()=> <div>account consumer</div>}))
vi.mock('./EmailChangeScreen',()=>({default:()=> <div>email consumer</div>}))
beforeEach(()=>{sessionStorage.clear();state.status.mockReset();history.replaceState(null,'','/');saveEmailChangeReturn('1','new@example.com')})
afterEach(()=>{sessionStorage.clear();history.replaceState(null,'','/')})
it.each(['login','unknown',''])('excludes unrelated Google return %s',async value=>{
 history.replaceState(null,'','/?google='+value)
 expect(isEmailChangeReturn()).toBe(false)
 render(<SettingsScreen type="account" go={()=>{}}/>)
 expect(screen.getByText('account consumer')).toBeInTheDocument()
 expect(state.status).not.toHaveBeenCalled()
})
it.each(['reauthenticated','link_required','idle','error'])('keeps %s in the account consumer despite an old draft',async status=>{
 history.replaceState(null,'','/?google=account')
 state.status.mockResolvedValue({enabled:true,status})
 await act(async()=>{render(<SettingsScreen type="account" go={()=>{}}/>)})
 expect(screen.getByText('account consumer')).toBeInTheDocument()
 expect(screen.queryByText('email consumer')).toBeNull()
})
it('restores only a verified email-change return with a valid draft',async()=>{
 history.replaceState(null,'','/?google=account')
 state.status.mockResolvedValue({enabled:true,status:'email_change_verified'})
 render(<SettingsScreen type="account" go={()=>{}}/>)
 expect(await screen.findByText('email consumer')).toBeInTheDocument()
})
it('does not restore a verified result without a draft',async()=>{
 sessionStorage.clear();history.replaceState(null,'','/?google=account')
 state.status.mockResolvedValue({enabled:true,status:'email_change_verified'})
 render(<SettingsScreen type="account" go={()=>{}}/>)
 expect(screen.queryByText('email consumer')).toBeNull()
 expect(state.status).not.toHaveBeenCalled()
})
