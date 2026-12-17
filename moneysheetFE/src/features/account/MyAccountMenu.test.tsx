import {mockDialog} from '../../test/mockDialog'

import {render,screen,fireEvent,act,within} from '@testing-library/react'
import {it,expect,vi,beforeEach} from 'vitest'
import MyAccountMenu from './MyAccountMenu'
const state=vi.hoisted(()=>({busy:false,logout:vi.fn()}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>state,authErrorMessage:()=> '로그아웃 실패'}))
vi.mock('./AccountManagement',()=>({default:({onClose}:{onClose:()=>void})=><div role="dialog" aria-label="탈퇴"><button onClick={onClose}>취소</button></div>}))
mockDialog()
beforeEach(()=>{state.busy=false;state.logout.mockReset().mockResolvedValue(undefined)})
it('opens three entries, moves keyboard focus, closes and restores the trigger',()=>{
 render(<MyAccountMenu/>)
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
it('opens existing deletion only on selection and asks before logout',()=>{
 render(<MyAccountMenu/>)
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'탈퇴 및 계정 삭제'}))
 expect(screen.getByRole('dialog',{name:'탈퇴'})).toBeInTheDocument();expect(state.logout).not.toHaveBeenCalled()
 fireEvent.click(screen.getByText('취소'))
 expect(screen.getByRole('button',{name:'계정 메뉴'})).toHaveFocus()
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'로그아웃'}))
 expect(state.logout).not.toHaveBeenCalled()
 expect(screen.getByRole('dialog',{name:'정말로 로그아웃 하시겠습니까?'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'취소'}))
 expect(state.logout).not.toHaveBeenCalled()
 expect(screen.getByRole('button',{name:'계정 메뉴'})).toHaveFocus()
})
it('disables the menu while authentication is pending',()=>{
 state.busy=true;render(<MyAccountMenu/>)
 expect(screen.getByRole('button',{name:'계정 메뉴'})).toBeDisabled()
})

it('keeps a failed logout confirmation open and permits explicit retry',async()=>{
 state.logout.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined)
 render(<MyAccountMenu/>)
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'로그아웃'}))
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'로그아웃'}))
 expect(await screen.findByRole('alert')).toHaveTextContent('로그아웃 실패')
 expect(state.logout).toHaveBeenCalledOnce()
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'로그아웃'}))
 await act(async()=>{})
 expect(state.logout).toHaveBeenCalledTimes(2)
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('prevents duplicate logout and cancellation while the confirmation request is pending',async()=>{
 let done!:()=>void
 state.logout.mockReturnValue(new Promise<void>(resolve=>{done=resolve}))
 render(<MyAccountMenu/>)
 fireEvent.click(screen.getByRole('button',{name:'계정 메뉴'}));fireEvent.click(screen.getByRole('menuitem',{name:'로그아웃'}))
 const dialog=screen.getByRole('dialog'),confirm=within(dialog).getByRole('button',{name:'로그아웃'})
 fireEvent.click(confirm);fireEvent.click(confirm);fireEvent(dialog,new Event('cancel',{cancelable:true}))
 expect(state.logout).toHaveBeenCalledOnce();expect(dialog).toBeInTheDocument()
 await act(async()=>done())
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
