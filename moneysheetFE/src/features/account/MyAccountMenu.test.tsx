
import {render,screen,fireEvent} from '@testing-library/react'
import {it,expect,vi,beforeEach} from 'vitest'
import MyAccountMenu from './MyAccountMenu'
const state=vi.hoisted(()=>({busy:false,logout:vi.fn()}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>state,authErrorMessage:()=> '로그아웃 실패'}))
vi.mock('./AccountManagement',()=>({default:({onClose}:{onClose:()=>void})=><div role="dialog" aria-label="탈퇴"><button onClick={onClose}>취소</button></div>}))
beforeEach(()=>{state.busy=false;state.logout.mockReset()})
it('opens three entries, moves keyboard focus, closes and restores the trigger',()=>{
 render(<MyAccountMenu onLogout={vi.fn()}/>)
 const trigger=screen.getByRole('button',{name:'계정 메뉴'})
 fireEvent.click(trigger)
 const logout=screen.getByRole('menuitem',{name:'로그아웃'})
 expect(logout).toHaveFocus()
 expect(screen.getByRole('menuitem',{name:'모든 기기에서 로그아웃'})).toBeDisabled()
 fireEvent.keyDown(logout,{key:'ArrowDown'})
 const deletion=screen.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'})
 expect(deletion).toHaveFocus()
 fireEvent.keyDown(deletion,{key:'Escape'})
 expect(screen.queryByRole('menu')).not.toBeInTheDocument();expect(trigger).toHaveFocus()
 fireEvent.click(trigger);fireEvent.pointerDown(document.body);expect(screen.queryByRole('menu')).not.toBeInTheDocument()
})
it('opens existing deletion only on selection and retains current logout until its confirmation commit',()=>{
 const logout=vi.fn();render(<MyAccountMenu onLogout={logout}/>)
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'}))
 expect(screen.getByRole('dialog',{name:'탈퇴'})).toBeInTheDocument();expect(logout).not.toHaveBeenCalled()
 fireEvent.click(screen.getByText('취소'))
 expect(screen.getByRole('button',{name:'계정 메뉴'})).toHaveFocus()
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'로그아웃'}))
 expect(logout).toHaveBeenCalledOnce()
})
it('disables the menu while authentication is pending',()=>{
 state.busy=true;render(<MyAccountMenu onLogout={vi.fn()}/>)
 expect(screen.getByRole('button',{name:'계정 메뉴'})).toBeDisabled()
})

it('shows a logout failure when reused without an external handler',async()=>{
 state.logout.mockRejectedValue(new Error('offline'))
 render(<MyAccountMenu/>)
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'로그아웃'}))
 expect(await screen.findByRole('alert')).toHaveTextContent('로그아웃 실패')
 expect(state.logout).toHaveBeenCalledOnce()
})
