import {mockDialog} from '../../test/mockDialog'
import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {expect,it,vi,beforeEach} from 'vitest'
import GoogleAuthEntry from './GoogleAuthEntry'
import GoogleAccountPanel from '../account/GoogleAccountPanel'
import type {GoogleApi,GoogleStatus} from './googleApi'
const auth=vi.hoisted(()=>({busy:false,retry:vi.fn(),logout:vi.fn().mockResolvedValue(undefined),completeAccountDeletion:vi.fn(),profile:{id:'7',nickname:'머니시트별명'},requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn()}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth,authErrorMessage:()=> '처리하지 못했어요. 다시 시도해 주세요.'}))
vi.mock('../legal/LegalNoticeDialog',()=>({default:({kind,onAgree,onClose}:{kind:string|null;onAgree:()=>void;onClose:()=>void})=>kind?<button type="button" onClick={()=>{onAgree();onClose()}}>문서 확인 완료</button>:null}))
mockDialog()
beforeEach(()=>vi.clearAllMocks())
function api(status:GoogleStatus={enabled:true,status:'idle',email:null,emailVerificationRequired:false}):GoogleApi{return {status:vi.fn().mockResolvedValue(status),start:vi.fn().mockResolvedValue('/api/v1/auth/google/authorization/google'),signup:vi.fn().mockResolvedValue(undefined),cancel:vi.fn().mockResolvedValue(undefined),methods:vi.fn().mockResolvedValue({passwordEnabled:true,googleLinked:false,googleEmail:null}),unlink:vi.fn().mockResolvedValue(undefined),deleteAccount:vi.fn().mockResolvedValue(undefined)}}
async function completeGoogleConsent(){fireEvent.click(await screen.findByRole('checkbox',{name:'모두 동의합니다'}));fireEvent.click(screen.getByRole('button',{name:'동의하고 계속하기'}))}
it('starts Google only on explicit click with the remember choice',async()=>{
 const a=api(),navigate=vi.fn();render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={a} navigate={navigate}/>)
 expect(a.start).not.toHaveBeenCalled();fireEvent.click(await screen.findByRole('button',{name:'Google 계정으로 계속하기'}))
 await waitFor(()=>expect(navigate).toHaveBeenCalledOnce());expect(a.start).toHaveBeenCalledWith({purpose:'login',rememberMe:true})
})
it('hides the feature when the server has not enabled Google login',async()=>{const a=api({enabled:false,status:'idle',email:null,emailVerificationRequired:false});render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} api={a}/>);await waitFor(()=>expect(a.status).toHaveBeenCalled());expect(screen.queryByRole('button')).not.toBeInTheDocument()})
it('keeps same-email conflicts out of automatic signup/link',async()=>{
 const a=api({enabled:true,status:'link_required',email:'person@gmail.com',emailVerificationRequired:false});render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} api={a}/>);
 expect(await screen.findByRole('status')).toHaveTextContent('기존 비밀번호');expect(a.signup).not.toHaveBeenCalled();expect(a.start).not.toHaveBeenCalled()
})
it('requires current password and explicit action before linking',async()=>{
 const a=api(),navigate=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a} navigate={navigate}/>);fireEvent.click(await screen.findByRole('button',{name:'Google 계정 연결'}));expect(screen.getByRole('button',{name:'확인 후 Google로 이동'})).toBeDisabled();fireEvent.change(screen.getByLabelText('연결 확인 비밀번호'),{target:{value:'my password'}});fireEvent.click(screen.getByRole('button',{name:'확인 후 Google로 이동'}));await waitFor(()=>expect(a.start).toHaveBeenCalledWith({purpose:'link',currentPassword:'my password'}))
})
it('does not unlink the last method or delete immediately after Google reauthentication',async()=>{
 const a=api({enabled:true,status:'reauthenticated',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});const changed=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={changed} api={a}/>);
 const button=await screen.findByRole('button',{name:'Google 계정 회원 탈퇴'});expect(changed).toHaveBeenCalledWith(false);expect(button).toBeDisabled();expect(screen.queryByRole('button',{name:'Google 연결 해제'})).not.toBeInTheDocument();expect(a.deleteAccount).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(button);await waitFor(()=>expect(a.deleteAccount).toHaveBeenCalledOnce())
})

it('offers Google reauthentication again after a deletion proof expires',async()=>{
 const a=api({enabled:true,status:'reauthenticated',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});vi.mocked(a.deleteAccount).mockRejectedValue(new (await import('../../api/httpClient')).ApiError(401,'UNAUTHENTICATED','expired'));
 render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);await screen.findByRole('button',{name:'Google 계정 회원 탈퇴'});fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(screen.getByRole('button',{name:'Google 계정 회원 탈퇴'}));
 expect(await screen.findByRole('button',{name:'회원 탈퇴를 위한 Google 확인'})).toBeInTheDocument();expect(auth.logout).not.toHaveBeenCalled()
})

it('clears a failed account lookup after retry succeeds',async()=>{
 const a=api();vi.mocked(a.methods).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({passwordEnabled:true,googleLinked:false,googleEmail:null})
 const changed=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={changed} api={a}/>);
 fireEvent.click(await screen.findByRole('button',{name:'Google 계정 다시 확인'}));await screen.findByRole('button',{name:'Google 계정 연결'});
 expect(screen.queryByText('Google 계정 상태를 확인하지 못했어요.')).not.toBeInTheDocument();expect(changed).toHaveBeenLastCalledWith(true)
})
it('ends local authentication after Google deletion without logout or reloading',async()=>{
 const a=api({enabled:true,status:'reauthenticated',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});
 render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);const button=await screen.findByRole('button',{name:'Google 계정 회원 탈퇴'});fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(button);
 await waitFor(()=>expect(auth.completeAccountDeletion).toHaveBeenCalledOnce());expect(auth.logout).not.toHaveBeenCalled();expect(auth.retry).not.toHaveBeenCalled()
})
it('explicitly restores email account actions when Google is disabled',async()=>{
 const a=api({enabled:false,status:'idle',email:null,emailVerificationRequired:false}),changed=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={changed} api={a}/>);
 await waitFor(()=>expect(changed).toHaveBeenLastCalledWith(true));expect(changed).toHaveBeenNthCalledWith(1,null);expect(a.methods).not.toHaveBeenCalled();expect(screen.queryByRole('button',{name:'Google ?? ??'})).not.toBeInTheDocument()
})

it('checks a password before unlinking the connected Google account',async()=>{
 const a=api();vi.mocked(a.methods).mockResolvedValue({passwordEnabled:true,googleLinked:true,googleEmail:'person@gmail.com'});render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);fireEvent.click(await screen.findByRole('button',{name:'Google 연결 정보'}));fireEvent.click(screen.getByRole('button',{name:'Google 연결 해제'}));expect(screen.getByRole('button',{name:'연결 해제 확인'})).toBeDisabled();fireEvent.change(screen.getByLabelText('연결 확인 비밀번호'),{target:{value:'current password'}});fireEvent.click(screen.getByRole('button',{name:'연결 해제 확인'}));await waitFor(()=>expect(a.unlink).toHaveBeenCalledWith('current password'));expect(auth.logout).toHaveBeenCalledTimes(1)
})
it('requires Google reauthentication before a Google-only deletion',async()=>{
 const a=api(),navigate=vi.fn();vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a} navigate={navigate}/>);fireEvent.click(await screen.findByRole('button',{name:'회원 탈퇴'}));expect(a.deleteAccount).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'회원 탈퇴를 위한 Google 확인'}));await waitFor(()=>expect(a.start).toHaveBeenCalledWith({purpose:'reauth'}));expect(a.unlink).not.toHaveBeenCalled()
})

it('shows the MoneySheet nickname in the linked Google row',async()=>{
 const a=api();vi.mocked(a.methods).mockResolvedValue({passwordEnabled:true,googleLinked:true,googleEmail:'person@gmail.com'});render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);const row=await screen.findByRole('button',{name:'Google 연결 정보'});expect(row).toHaveTextContent('머니시트별명');expect(row).not.toHaveTextContent('person@gmail.com')
})

it('uses the Google name and photo immediately after explicit consent without a profile editor',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:' Google User ',hasPhoto:true,photoDataUrl:'data:image/jpeg;base64,AQID'});render(<GoogleAuthEntry rememberMe api={a} onSignupModeChange={vi.fn()}/>);
 await screen.findByRole('dialog');expect(a.signup).not.toHaveBeenCalled();expect(screen.queryByRole('textbox',{name:'닉네임'})).not.toBeInTheDocument();await completeGoogleConsent()
 await waitFor(()=>expect(a.signup).toHaveBeenCalledWith(expect.objectContaining({nickname:'Google User',useGooglePhoto:true,termsAgreed:true,privacyAgreed:true,ageConfirmed:true})));expect(a.signup).toHaveBeenCalledTimes(1);expect(auth.retry).toHaveBeenCalledTimes(1);expect(screen.queryByRole('heading',{name:'프로필 편집'})).not.toBeInTheDocument()
})
it('asks only for a nickname if the Google name is absent and respects the request limit',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:null});render(<GoogleAuthEntry rememberMe api={a} onSignupModeChange={vi.fn()}/>);await completeGoogleConsent();expect(a.signup).not.toHaveBeenCalled();const input=screen.getByRole('textbox',{name:'닉네임'});fireEvent.change(input,{target:{value:'😀'.repeat(26)}});expect(screen.getByRole('button',{name:'가입 완료'})).toBeDisabled();fireEvent.change(input,{target:{value:'😀'.repeat(25)}});fireEvent.click(screen.getByRole('button',{name:'가입 완료'}));await waitFor(()=>expect(a.signup).toHaveBeenCalledTimes(1));expect(screen.queryByRole('checkbox',{name:'Google 프로필 사진 사용 (선택)'})).not.toBeInTheDocument()
})
it('allows correcting a conflicting automatic nickname without asking for consent again',async()=>{
 const {ApiError}=await import('../../api/httpClient');const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Taken'});vi.mocked(a.signup).mockRejectedValueOnce(new ApiError(409,'CONFLICT','nickname',[{field:'nickname',message:'이미 사용 중인 닉네임입니다.'}]));render(<GoogleAuthEntry rememberMe api={a} onSignupModeChange={vi.fn()}/>);await completeGoogleConsent();const input=await screen.findByRole('textbox',{name:'닉네임'});expect(input).toHaveValue('Taken');expect(a.signup).toHaveBeenCalledTimes(1);expect(screen.queryByRole('dialog')).not.toBeInTheDocument();fireEvent.change(input,{target:{value:'Available'}});fireEvent.click(screen.getByRole('button',{name:'가입 다시 시도'}));await waitFor(()=>expect(a.signup).toHaveBeenCalledTimes(2));expect(vi.mocked(a.signup).mock.calls[1][0]).toMatchObject({nickname:'Available',useGooglePhoto:true,termsAgreed:true,privacyAgreed:true,ageConfirmed:true})
})
it('does not repeat signup automatically after an uncertain response',async()=>{
 const {ApiError}=await import('../../api/httpClient');const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Name'});vi.mocked(a.signup).mockRejectedValueOnce(new ApiError(0,'NETWORK','lost'));render(<GoogleAuthEntry rememberMe api={a} onSignupModeChange={vi.fn()}/>);await completeGoogleConsent();fireEvent.click(await screen.findByRole('button',{name:'가입 상태 다시 확인'}));expect(auth.retry).toHaveBeenCalledTimes(1);expect(a.signup).toHaveBeenCalledTimes(1);expect(screen.queryByRole('button',{name:'가입 다시 시도'})).not.toBeInTheDocument()
})
it('cancels from the consent dialog and invalidates its signup even if status refresh fails',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Name'});vi.mocked(a.status).mockResolvedValueOnce({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Name'}).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({enabled:true,status:'idle',email:null,emailVerificationRequired:false});const changed=vi.fn();render(<GoogleAuthEntry rememberMe api={a} onSignupModeChange={changed}/>);const dialog=await screen.findByRole('dialog');fireEvent(dialog,new Event('cancel',{cancelable:true}));await screen.findByText('Google 상태를 확인하지 못했어요. 다시 확인해 주세요.');expect(a.signup).not.toHaveBeenCalled();expect(changed).toHaveBeenLastCalledWith(false);fireEvent.click(screen.getByRole('button',{name:'Google 상태 다시 확인'}));await screen.findByRole('button',{name:'Google 계정으로 계속하기'})
})
it('keeps explicit consent when its cancellation request fails',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Name'});vi.mocked(a.cancel).mockRejectedValueOnce(new Error('offline'));render(<GoogleAuthEntry rememberMe api={a} onSignupModeChange={vi.fn()}/>);const dialog=await screen.findByRole('dialog');fireEvent.click(screen.getByRole('checkbox',{name:'모두 동의합니다'}));fireEvent(dialog,new Event('cancel',{cancelable:true}));await screen.findByRole('alert');expect(screen.getByRole('checkbox',{name:'모두 동의합니다'})).toBeChecked();expect(a.signup).not.toHaveBeenCalled();expect(a.status).toHaveBeenCalledTimes(1)
})
it('preserves additional email verification when Google email is not authoritative',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@example.org',emailVerificationRequired:true,name:'Verified Name'});auth.requestEmailVerification.mockResolvedValueOnce({challengeId:'12345678-1234-1234-1234-123456789abc',expiresAt:new Date(Date.now()+600000).toISOString(),resendAfterSeconds:60});auth.confirmEmailVerification.mockResolvedValueOnce({verificationToken:'A'.repeat(43),expiresAt:new Date(Date.now()+600000).toISOString()});render(<GoogleAuthEntry rememberMe api={a} onSignupModeChange={vi.fn()}/>);await completeGoogleConsent();expect(a.signup).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'가입 완료'})).toBeDisabled();fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}));fireEvent.change(await screen.findByLabelText('인증번호'),{target:{value:'012345'}});fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}));await screen.findByText('이메일 인증이 완료됐어요.');fireEvent.click(screen.getByRole('button',{name:'가입 완료'}));await waitFor(()=>expect(a.signup).toHaveBeenCalledWith(expect.objectContaining({nickname:'Verified Name',verificationToken:'A'.repeat(43),useGooglePhoto:true})))
})
