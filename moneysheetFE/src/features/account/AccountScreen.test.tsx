vi.mock('./useAccountPolicy',()=>({useAccountPolicy:()=>({allowed:true,protectedAccount:false,loading:false,error:false,refresh:vi.fn(),handleError:vi.fn()})}))
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import AccountManagement from './AccountManagement'
import Settings from './SettingsScreen'
import ProfileSettingsScreen from './ProfileSettingsScreen'
import { AuthProvider, useAuth, authErrorMessage } from '../auth/AuthProvider'
import type { AuthApi } from '../auth/authApi'
import { ApiError } from '../../api/httpClient'
vi.mock('../auth/googleApi',()=>({googleApi:{status:vi.fn().mockResolvedValue({enabled:false,status:'idle',email:null,emailVerificationRequired:false})}}))
HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}
HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}
const profile={id:'7',email:'a@example.com',nickname:'Nick'}
function api():AuthApi{return {requestEmailVerification: vi.fn(), confirmEmailVerification: vi.fn(), me: vi.fn().mockResolvedValue(profile),login:vi.fn(),signup:vi.fn(),logoutAll:vi.fn().mockResolvedValue(undefined),logout:vi.fn(),resetCsrf:vi.fn(),restoreSession:vi.fn().mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','expired')),onUnauthorized:vi.fn(()=>()=>{}),uploadAvatar: vi.fn(), deleteAvatar: vi.fn(), updateProfile:vi.fn().mockResolvedValue({...profile,nickname:'New'}),changePassword:vi.fn().mockResolvedValue(undefined),deleteAccount:vi.fn().mockResolvedValue(undefined)}}
function Probe({profileScreen=false,deletionOnly=false}:{profileScreen?:boolean;deletionOnly?:boolean}){const a=useAuth();if(a.initializing)return null;if(!a.profile)return <p>로그인 필요 {a.notice}</p>;return <><p>현재 사용자: {a.profile.nickname}</p><>{deletionOnly?<AccountManagement deletionOnly/>:profileScreen?<ProfileSettingsScreen go={()=>{}}/>:<Settings type="account" go={()=>{}}/>}</></>}
const start=(a:AuthApi,profileScreen=false,deletionOnly=false)=>render(<AuthProvider api={a}><Probe profileScreen={profileScreen} deletionOnly={deletionOnly}/></AuthProvider>)
it('updates nickname without logging out or letting an old profile overwrite it',async()=>{
 const a=api();start(a,true);await userEvent.click(await screen.findByRole('button',{name:'닉네임 수정'}));const dialog=within(await screen.findByRole('dialog',{name:'닉네임 수정'}));const field=dialog.getByRole('textbox',{name:'닉네임'});await waitFor(()=>expect(field).toHaveValue('Nick'));let resolve!:(v:typeof profile)=>void;vi.mocked(a.me).mockReturnValueOnce(new Promise(r=>{resolve=r}));act(()=>window.dispatchEvent(new Event('focus')))
 fireEvent.change(field,{target:{value:' New '}});fireEvent.click(dialog.getByRole('button',{name:'닉네임 저장'}));expect(await screen.findByText('현재 사용자: New')).toBeInTheDocument();await act(async()=>resolve(profile));expect(screen.getByText('현재 사용자: New')).toBeInTheDocument();expect(a.updateProfile).toHaveBeenCalledWith({nickname:'New'})
})
it('keeps password inputs and session on incorrect current password',async()=>{
 const a=api();vi.mocked(a.changePassword).mockRejectedValue(new ApiError(401,'INVALID_CREDENTIALS','bad'));start(a);await userEvent.click(await screen.findByRole('button',{name:'비밀번호 변경'}));fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:' current '}});fireEvent.change(screen.getByLabelText('새 비밀번호'),{target:{value:'new secure password!'}});fireEvent.change(screen.getByLabelText('새 비밀번호 확인'),{target:{value:'new secure password!'}});await userEvent.click(screen.getByRole('button',{name:'비밀번호 변경하기'}));expect(await screen.findByRole('alert')).toHaveTextContent('현재 비밀번호');expect(screen.getByLabelText('현재 비밀번호')).toHaveValue(' current ');expect(screen.getByText('현재 사용자: Nick')).toBeInTheDocument()
})
it('requires matching new passwords and clears the session after successful change',async()=>{
 const a=api();start(a);await userEvent.click(await screen.findByRole('button',{name:'비밀번호 변경'}));fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'current'}});fireEvent.change(screen.getByLabelText('새 비밀번호'),{target:{value:'new secure password!'}});expect(screen.getByRole('button',{name:'비밀번호 변경하기'})).toBeDisabled();fireEvent.change(screen.getByLabelText('새 비밀번호 확인'),{target:{value:'new secure password!'}});await userEvent.click(screen.getByRole('button',{name:'비밀번호 변경하기'}));expect(await screen.findByText(/로그인 필요/)).toHaveTextContent('비밀번호가 변경');expect(a.resetCsrf).toHaveBeenCalled()
})
it('requires explicit deletion confirmation and removes only own guide state',async()=>{
 const a=api();localStorage.setItem('moneysheet:onboarding:v1:7','done');localStorage.setItem('moneysheet:onboarding:v1:8','done');start(a,false,true);await screen.findByRole('dialog',{name:'회원 탈퇴'});fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'current'}});await userEvent.click(screen.getByRole('button',{name:'회원 탈퇴'}));await screen.findByText(/로그인 필요/);expect(a.deleteAccount).toHaveBeenCalledWith({currentPassword:'current'});expect(localStorage.getItem('moneysheet:onboarding:v1:7')).toBeNull();expect(localStorage.getItem('moneysheet:onboarding:v1:8')).toBe('done')
})
it('prevents duplicate submissions while pending and keeps inputs on network failure',async()=>{
 const a=api();let reject!:(e:unknown)=>void;vi.mocked(a.updateProfile).mockReturnValue(new Promise((_,r)=>{reject=r}));start(a,true);await userEvent.click(await screen.findByRole('button',{name:'닉네임 수정'}));const dialog=within(await screen.findByRole('dialog',{name:'닉네임 수정'}));const field=dialog.getByRole('textbox',{name:'닉네임'});await waitFor(()=>expect(field).toHaveValue('Nick'));fireEvent.change(field,{target:{value:'New'}});const button=dialog.getByRole('button',{name:'닉네임 저장'});await userEvent.click(button);await userEvent.click(button);expect(a.updateProfile).toHaveBeenCalledTimes(1);await act(async()=>reject(new ApiError(0,'NETWORK','offline')));expect(await dialog.findByRole('alert')).toBeInTheDocument();expect(field).toHaveValue('New')
})

it('removes the duplicate profile link from account management',async()=>{start(api());await screen.findByRole('button',{name:'비밀번호 변경'});expect(screen.queryByRole('button',{name:'프로필 설정'})).not.toBeInTheDocument()})
it('connects nickname conflicts to the input and permits correction',async()=>{
 const a=api();vi.mocked(a.updateProfile).mockRejectedValueOnce(new ApiError(409,'CONFLICT','conflict',[{field:'nickname',message:'이미 사용 중인 닉네임입니다.'}]));start(a,true);await userEvent.click(await screen.findByRole('button',{name:'닉네임 수정'}));const dialog=within(await screen.findByRole('dialog',{name:'닉네임 수정'}));const field=dialog.getByRole('textbox',{name:'닉네임'});fireEvent.change(field,{target:{value:'Taken'}});fireEvent.click(dialog.getByRole('button',{name:'닉네임 저장'}));await dialog.findByText('이미 사용 중인 닉네임입니다.');expect(field).toHaveValue('Taken');expect(field).toHaveAttribute('aria-invalid','true');expect(field).toHaveAccessibleDescription('이미 사용 중인 닉네임입니다.');fireEvent.change(field,{target:{value:'New'}});expect(dialog.queryByText('이미 사용 중인 닉네임입니다.')).not.toBeInTheDocument();fireEvent.click(dialog.getByRole('button',{name:'닉네임 저장'}));expect(await screen.findByText('현재 사용자: New')).toBeInTheDocument();await waitFor(()=>expect(screen.queryByRole('dialog',{name:'닉네임 수정'})).not.toBeInTheDocument());expect(a.updateProfile).toHaveBeenLastCalledWith({nickname:'New'});
})
it('uses 10-20 Unicode characters for new passwords while keeping a long current password',async()=>{
 start(api());await userEvent.click(await screen.findByRole('button',{name:'비밀번호 변경'}));fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'x'.repeat(30)}});
 for(const n of [9,10,20,21]){for(const label of ['새 비밀번호','새 비밀번호 확인'])fireEvent.change(screen.getByLabelText(label),{target:{value:'😀'.repeat(n)}});if(n===10||n===20)expect(screen.getByRole('button',{name:'비밀번호 변경하기'})).toBeEnabled();else expect(screen.getByRole('button',{name:'비밀번호 변경하기'})).toBeDisabled();}
})

it('keeps email-only deletion editable after server failure and clears authentication only after success',async()=>{
 const a=api();vi.mocked(a.deleteAccount).mockRejectedValueOnce(new ApiError(500,'INTERNAL','server error')).mockResolvedValueOnce(undefined);start(a,false,true);
 await screen.findByRole('dialog',{name:'회원 탈퇴'});fireEvent.change(screen.getByLabelText('현재 비밀번호'),{target:{value:'current'}});
 fireEvent.click(screen.getByRole('button',{name:'회원 탈퇴'}));await screen.findByRole('alert');expect(screen.getByText('현재 사용자: Nick')).toBeInTheDocument();expect(screen.getByLabelText('현재 비밀번호')).toHaveValue('current');
 fireEvent.click(screen.getByRole('button',{name:'회원 탈퇴'}));await screen.findByText(/로그인 필요/);expect(a.deleteAccount).toHaveBeenCalledTimes(2)
})

it('explains a server-side demo account protection rejection',()=>{
 expect(authErrorMessage(new ApiError(403,'DEMO_ACCOUNT_PROTECTED','blocked'))).toBe('시연 계정은 비밀번호·이메일 변경과 회원 탈퇴가 제한돼요.')
})
