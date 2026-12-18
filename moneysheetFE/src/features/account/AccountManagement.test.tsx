import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import AccountManagement from './AccountManagement'
mockDialog()
const state=vi.hoisted(()=>({notify:null as null|((value:boolean|null)=>void)}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({profile:{email:'test@example.com'},busy:false})}))
vi.mock('./GoogleAccountPanel',()=>({default:({onPasswordEnabled}:{onPasswordEnabled:(value:boolean|null)=>void})=>{state.notify=onPasswordEnabled;return null}}))
it('waits for methods, closes stale password dialogs and restores email menus explicitly',async()=>{
 render(<AccountManagement/>);
 expect(screen.queryByRole('button',{name:'비밀번호 변경'})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'회원 탈퇴'})).not.toBeInTheDocument();expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 act(()=>state.notify?.(true));fireEvent.click(screen.getByRole('button',{name:'비밀번호 변경'}));await screen.findByRole('dialog',{name:'비밀번호 변경'});
 act(()=>state.notify?.(null));expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'회원 탈퇴'})).not.toBeInTheDocument();
 act(()=>state.notify?.(false));expect(screen.queryByRole('button',{name:'비밀번호 변경'})).not.toBeInTheDocument();
 act(()=>state.notify?.(true));await waitFor(()=>expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeEnabled());expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('opens only a preparation notice for email changes',async()=>{
 render(<AccountManagement/>);fireEvent.click(screen.getByRole('button',{name:/이메일 주소 변경/}));expect(screen.getByRole('alertdialog',{name:'이메일 주소 변경'})).toHaveTextContent('기능 준비 중입니다.');fireEvent.click(screen.getByRole('button',{name:'확인'}));await waitFor(()=>expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
})
