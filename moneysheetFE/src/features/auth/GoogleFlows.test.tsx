import {mockDialog} from '../../test/mockDialog'
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {expect,it,vi,beforeEach} from 'vitest'
import GoogleAuthEntry from './GoogleAuthEntry'
import {saveGoogleSignupConsent,restoreGoogleSignupConsent} from './googleSignupConsent'
import GoogleAccountPanel from '../account/GoogleAccountPanel'
import type {GoogleApi,GoogleStatus} from './googleApi'
const auth=vi.hoisted(()=>({busy:false,retry:vi.fn(),logout:vi.fn().mockResolvedValue(undefined),completeAccountDeletion:vi.fn(),profile:{id:'7',nickname:'머니시트별명'},requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn()}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth,authErrorMessage:()=> '처리하지 못했어요. 다시 시도해 주세요.'}))
vi.mock('../legal/LegalNoticeDialog',()=>({default:({kind,onAgree,onClose}:{kind:string|null;onAgree:()=>void;onClose:()=>void})=>kind?<button type="button" onClick={()=>{onAgree();onClose()}}>문서 확인 완료</button>:null}))
mockDialog()
beforeEach(()=>{vi.clearAllMocks();sessionStorage.clear();window.history.replaceState(null,'','/')})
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
it('requires nickname, both read consents and age before Google signup',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false});render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent();
 const submit=await screen.findByRole('button',{name:'저장'});expect(submit).toBeDisabled();fireEvent.change(screen.getByRole('textbox',{name:'닉네임'}),{target:{value:'New Name'}})

 expect(submit).toBeEnabled();fireEvent.click(submit)
 await waitFor(()=>expect(a.signup).toHaveBeenCalledWith(expect.objectContaining({nickname:'New Name',termsAgreed:true,privacyAgreed:true,ageConfirmed:true})));expect(auth.retry).toHaveBeenCalled()
})
it('preserves signup input after failure and permits retry',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.signup).mockRejectedValueOnce(new Error('failure'))
 render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent();const submit=await screen.findByRole('button',{name:'저장'});fireEvent.change(screen.getByRole('textbox',{name:'닉네임'}),{target:{value:'Name'}})

 fireEvent.click(submit);await screen.findByRole('alert');expect(screen.getByRole('textbox',{name:'닉네임'})).toHaveValue('Name');fireEvent.click(submit);await waitFor(()=>expect(a.signup).toHaveBeenCalledTimes(2))
})
it('requires current password and explicit action before linking',async()=>{
 const a=api(),navigate=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a} navigate={navigate}/>);fireEvent.click(await screen.findByRole('button',{name:'Google 계정 연결'}));expect(screen.getByRole('button',{name:'확인 후 Google로 이동'})).toBeDisabled();fireEvent.change(screen.getByLabelText('연결 확인 비밀번호'),{target:{value:'my password'}});fireEvent.click(screen.getByRole('button',{name:'확인 후 Google로 이동'}));await waitFor(()=>expect(a.start).toHaveBeenCalledWith({purpose:'link',currentPassword:'my password'}))
})
it('does not unlink the last method or delete immediately after Google reauthentication',async()=>{
 const a=api({enabled:true,status:'reauthenticated',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});const changed=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={changed} api={a}/>);
 const button=await screen.findByRole('button',{name:'Google 계정 회원 탈퇴'});expect(changed).toHaveBeenCalledWith(false);expect(button).toBeEnabled();expect(screen.queryByRole('button',{name:'Google 연결 해제'})).not.toBeInTheDocument();expect(a.deleteAccount).not.toHaveBeenCalled();fireEvent.click(button);await waitFor(()=>expect(a.deleteAccount).toHaveBeenCalledOnce())
})

it('offers Google reauthentication again after a deletion proof expires',async()=>{
 const a=api({enabled:true,status:'reauthenticated',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});vi.mocked(a.deleteAccount).mockRejectedValue(new (await import('../../api/httpClient')).ApiError(401,'UNAUTHENTICATED','expired'));
 render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);await screen.findByRole('button',{name:'Google 계정 회원 탈퇴'});fireEvent.click(screen.getByRole('button',{name:'Google 계정 회원 탈퇴'}));
 expect(await screen.findByRole('button',{name:'회원 탈퇴'})).toBeInTheDocument();expect(auth.logout).not.toHaveBeenCalled()
})

it('suggests the Google name and previews only the session photo, allowing opt out',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Google Name',hasPhoto:true,photoDataUrl:'data:image/jpeg;base64,AQID'});render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent();
 expect(screen.queryByRole('button',{name:'가입 취소'})).not.toBeInTheDocument();expect(a.signup).not.toHaveBeenCalled();expect(await screen.findByRole('textbox',{name:'닉네임'})).toHaveValue('Google Name');expect(screen.getByRole('img')).toHaveAttribute('src','data:image/jpeg;base64,AQID');
 const choice=screen.getByRole('checkbox',{name:'Google 프로필 사진 사용 (선택)'});expect(choice).toBeChecked();fireEvent.click(choice);

 fireEvent.click(screen.getByRole('button',{name:'저장'}));
 await waitFor(()=>expect(a.signup).toHaveBeenCalledWith(expect.objectContaining({nickname:'Google Name',useGooglePhoto:false})));
})
it('keeps the editable name when a photo preview fails and falls back to the default avatar',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Google Name',hasPhoto:true,photoDataUrl:'data:image/jpeg;base64,AQID'});render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent();
 const image=await screen.findByRole('img');fireEvent.change(screen.getByRole('textbox',{name:'닉네임'}),{target:{value:'Edited'}});fireEvent.error(image);
 expect(screen.getByRole('textbox',{name:'닉네임'})).toHaveValue('Edited');expect(screen.queryByRole('img',{name:'Google에서 가져온 프로필 사진'})).not.toBeInTheDocument();expect(screen.getByText(/기본 이미지로 가입/)).toBeVisible();
})

it('clears a failed account lookup after retry succeeds',async()=>{
 const a=api();vi.mocked(a.methods).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({passwordEnabled:true,googleLinked:false,googleEmail:null})
 const changed=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={changed} api={a}/>);
 fireEvent.click(await screen.findByRole('button',{name:'Google 계정 다시 확인'}));await screen.findByRole('button',{name:'Google 계정 연결'});
 expect(screen.queryByText('Google 계정 상태를 확인하지 못했어요.')).not.toBeInTheDocument();expect(changed).toHaveBeenLastCalledWith(true)
})
it('ends local authentication after Google deletion without logout or reloading',async()=>{
 const a=api({enabled:true,status:'reauthenticated',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});
 render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);const button=await screen.findByRole('button',{name:'Google 계정 회원 탈퇴'});fireEvent.click(button);
 await waitFor(()=>expect(auth.completeAccountDeletion).toHaveBeenCalledOnce());expect(auth.logout).not.toHaveBeenCalled();expect(auth.retry).not.toHaveBeenCalled()
})
it('invalidates cancelled signup even when the following status request fails',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.status).mockResolvedValueOnce({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false}).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({enabled:true,status:'idle',email:null,emailVerificationRequired:false});
 let cancel:(()=>Promise<boolean>)|null=null;const changed=vi.fn();render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={changed} onCancelSignupReady={value=>{cancel=value}} api={a}/>);await completeGoogleConsent();await act(async()=>{await cancel?.()});
 await screen.findByText('Google 상태를 확인하지 못했어요. 다시 확인해 주세요.');expect(screen.queryByRole('textbox',{name:'닉네임'})).not.toBeInTheDocument();expect(changed).toHaveBeenLastCalledWith(false);
 fireEvent.click(screen.getByRole('button',{name:'Google 상태 다시 확인'}));await screen.findByRole('button',{name:'Google 계정으로 계속하기'});expect(screen.queryByRole('button',{name:'저장'})).not.toBeInTheDocument()
})
it('keeps signup values and consent when cancellation itself fails',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false});vi.mocked(a.cancel).mockRejectedValue(new Error('offline'));
 let cancel:(()=>Promise<boolean>)|null=null;render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} onCancelSignupReady={value=>{cancel=value}} api={a}/>);await completeGoogleConsent();fireEvent.change(await screen.findByRole('textbox',{name:'닉네임'}),{target:{value:'Keep'}});await act(async()=>{await cancel?.()});await screen.findByRole('alert');
 expect(screen.getByRole('textbox',{name:'닉네임'})).toHaveValue('Keep');expect(a.status).toHaveBeenCalledTimes(1)
})
it('uses the server UTF-16 nickname limit for Google signup',async()=>{
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false});render(<GoogleAuthEntry rememberMe={false} onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent();const nickname=await screen.findByRole('textbox',{name:'닉네임'});

 fireEvent.change(nickname,{target:{value:'😀'.repeat(25)}});expect(screen.getByRole('button',{name:'저장'})).toBeEnabled();fireEvent.change(nickname,{target:{value:'😀'.repeat(26)}});expect(screen.getByRole('button',{name:'저장'})).toBeDisabled()
})

it('explicitly restores email account actions when Google is disabled',async()=>{
 const a=api({enabled:false,status:'idle',email:null,emailVerificationRequired:false}),changed=vi.fn();render(<GoogleAccountPanel onPasswordEnabled={changed} api={a}/>);
 await waitFor(()=>expect(changed).toHaveBeenLastCalledWith(true));expect(changed).toHaveBeenNthCalledWith(1,null);expect(a.methods).not.toHaveBeenCalled();expect(screen.queryByRole('button',{name:'Google ?? ??'})).not.toBeInTheDocument()
})

it('checks a password before unlinking the connected Google account',async()=>{
 const a=api();vi.mocked(a.methods).mockResolvedValue({passwordEnabled:true,googleLinked:true,googleEmail:'person@gmail.com'});render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);fireEvent.click(await screen.findByRole('button',{name:'Google 연결 정보'}));fireEvent.click(screen.getByRole('button',{name:'Google 연결 해제'}));expect(screen.getByLabelText('연결 확인 비밀번호')).toHaveFocus();expect(screen.getByRole('button',{name:'연결 해제'})).toBeDisabled();fireEvent.change(screen.getByLabelText('연결 확인 비밀번호'),{target:{value:'current password'}});fireEvent.click(screen.getByRole('button',{name:'연결 해제'}));await waitFor(()=>expect(a.unlink).toHaveBeenCalledWith('current password'));expect(auth.logout).toHaveBeenCalledTimes(1)
})
it('requires Google reauthentication before a Google-only deletion',async()=>{
 const a=api(),navigate=vi.fn();vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'person@gmail.com'});render(<GoogleAccountPanel deletionOnly onPasswordEnabled={vi.fn()} api={a} navigate={navigate}/>);await screen.findByRole('dialog',{name:'회원 탈퇴'});expect(a.deleteAccount).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'회원 탈퇴'}));await waitFor(()=>expect(a.start).toHaveBeenCalledWith({purpose:'reauth'}));expect(a.unlink).not.toHaveBeenCalled()
})

it('shows the MoneySheet nickname in the linked Google row',async()=>{
 const a=api();vi.mocked(a.methods).mockResolvedValue({passwordEnabled:true,googleLinked:true,googleEmail:'person@gmail.com'});render(<GoogleAccountPanel onPasswordEnabled={vi.fn()} api={a}/>);const row=await screen.findByRole('button',{name:'Google 연결 정보'});expect(row).toHaveTextContent('머니시트별명');expect(row).not.toHaveTextContent('person@gmail.com')
})


it('ignores a Google authorization response after the entry unmounts',async()=>{
 const a=api(),navigate=vi.fn();let resolve!:(url:string)=>void
 vi.mocked(a.start).mockReturnValue(new Promise<string>(done=>{resolve=done}))
 const entry=render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={a} navigate={navigate}/>)
 fireEvent.click(await screen.findByRole('button',{name:'Google 계정으로 계속하기'}));expect(a.start).toHaveBeenCalledOnce()
 entry.unmount();await act(async()=>{resolve('/api/v1/auth/google/authorization/google')})
 expect(navigate).not.toHaveBeenCalled()
})

it('carries the first consent through Google navigation and removes it after signup succeeds',async()=>{
 const a=api(),navigate=vi.fn(),consent={termsAgreed:true,privacyAgreed:true,ageConfirmed:true}
 const entry=render(<GoogleAuthEntry consent={consent} rememberMe onSignupModeChange={vi.fn()} api={a} navigate={navigate}/>)
 fireEvent.click(await screen.findByRole('button',{name:'Google 계정으로 계속하기'}))
 await waitFor(()=>expect(navigate).toHaveBeenCalledOnce());entry.unmount()
 window.history.replaceState(null,'','/?google=login')
 const returned=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Name'})
 render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={returned}/>)
 fireEvent.click(await screen.findByRole('button',{name:'저장'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 await waitFor(()=>expect(returned.signup).toHaveBeenCalledWith(expect.objectContaining(consent)))
 expect(restoreGoogleSignupConsent('person@gmail.com')).toBeNull()
})
it('preserves restored consent after a failed cancel, then clears it on a successful cancel',async()=>{
 window.history.replaceState(null,'','/?google=login');saveGoogleSignupConsent({termsAgreed:true,privacyAgreed:true,ageConfirmed:true})
 const a=api({enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Name'})
 vi.mocked(a.cancel).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
 let cancel:(()=>Promise<boolean>)|null=null
 render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} onCancelSignupReady={value=>{cancel=value}} api={a}/>)
 await screen.findByRole('textbox',{name:'닉네임'});await act(async()=>{await cancel?.()})
 expect(restoreGoogleSignupConsent('person@gmail.com')).not.toBeNull()
 await act(async()=>{await cancel?.()})
 expect(restoreGoogleSignupConsent('person@gmail.com')).toBeNull()
})

const initialResult:GoogleStatus={enabled:true,status:'signup_required',email:'person@gmail.com',emailVerificationRequired:false,name:'Original',resultId:'11111111-1111-4111-8111-111111111111'}
it('refreshes a replaced signup result after failure and submits only the new result',async()=>{
 const next={...initialResult,name:'Replacement',resultId:'22222222-2222-4222-8222-222222222222'},a=api(initialResult)
 vi.mocked(a.status).mockResolvedValueOnce(initialResult).mockResolvedValue(next);vi.mocked(a.signup).mockRejectedValueOnce(new Error('conflict'))
 render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent()
 fireEvent.change(screen.getByRole('textbox',{name:'닉네임'}),{target:{value:'Old edit'}});fireEvent.click(screen.getByRole('button',{name:'저장'}))
 await waitFor(()=>expect(a.status).toHaveBeenCalledTimes(2));await completeGoogleConsent()
 expect(screen.getByRole('textbox',{name:'닉네임'})).toHaveValue('Replacement');expect(screen.getByRole('alert')).toBeVisible()
 fireEvent.click(screen.getByRole('button',{name:'저장'}));await waitFor(()=>expect(a.signup).toHaveBeenCalledTimes(2))
 expect(a.signup).toHaveBeenLastCalledWith(expect.objectContaining({nickname:'Replacement',resultId:next.resultId}))
})
it('keeps edited signup values and consent when the refreshed result ID is unchanged',async()=>{
 const a=api(initialResult);vi.mocked(a.status).mockResolvedValueOnce(initialResult).mockResolvedValue({...initialResult,name:'New server suggestion'});vi.mocked(a.signup).mockRejectedValueOnce(new Error('validation'))
 render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent()
 fireEvent.change(screen.getByRole('textbox',{name:'닉네임'}),{target:{value:'Keep edit'}});fireEvent.click(screen.getByRole('button',{name:'저장'}))
 await waitFor(()=>expect(a.status).toHaveBeenCalledTimes(2));await waitFor(()=>expect(screen.getByRole('button',{name:'저장'})).toBeEnabled())
 expect(screen.getByRole('textbox',{name:'닉네임'})).toHaveValue('Keep edit');expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'저장'}));await waitFor(()=>expect(a.signup).toHaveBeenCalledTimes(2))
 expect(a.signup).toHaveBeenLastCalledWith(expect.objectContaining({nickname:'Keep edit',resultId:initialResult.resultId}))
})
it('preserves signup values and the original failure when status refresh fails',async()=>{
 const a=api(initialResult);vi.mocked(a.status).mockResolvedValueOnce(initialResult).mockRejectedValue(new Error('offline'));vi.mocked(a.signup).mockRejectedValue(new Error('validation'))
 render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={a}/>);await completeGoogleConsent()
 fireEvent.change(screen.getByRole('textbox',{name:'닉네임'}),{target:{value:'Keep edit'}});fireEvent.click(screen.getByRole('button',{name:'저장'}))
 await waitFor(()=>expect(a.status).toHaveBeenCalledTimes(2));await waitFor(()=>expect(screen.getByRole('button',{name:'저장'})).toBeEnabled())
 expect(screen.getByRole('textbox',{name:'닉네임'})).toHaveValue('Keep edit');expect(screen.getByRole('alert')).toHaveTextContent('처리하지 못했어요. 다시 시도해 주세요.');expect(auth.retry).not.toHaveBeenCalled()
})
it('ignores a refreshed signup result after the entry is unmounted',async()=>{
 let resolve!:(status:GoogleStatus)=>void
 const a=api(initialResult),changed=vi.fn();vi.mocked(a.status).mockResolvedValueOnce(initialResult).mockImplementation(()=>new Promise(done=>{resolve=done}));vi.mocked(a.signup).mockRejectedValue(new Error('conflict'))
 const entry=render(<GoogleAuthEntry rememberMe onSignupModeChange={changed} api={a}/>);await completeGoogleConsent();fireEvent.click(screen.getByRole('button',{name:'저장'}))
 await waitFor(()=>expect(a.status).toHaveBeenCalledTimes(2));entry.unmount();changed.mockClear()
 await act(async()=>{resolve({...initialResult,resultId:'22222222-2222-4222-8222-222222222222'})});expect(changed).not.toHaveBeenCalled();expect(auth.retry).not.toHaveBeenCalled()
})

it.each(['ios','pwa'])('opens the saved-account bottom dialog on %s before redirecting',async kind=>{
 vi.spyOn(navigator,'userAgent','get').mockReturnValue(kind==='ios'?'iPhone':'Chrome')
 vi.stubGlobal('matchMedia',vi.fn((query:string)=>({matches:kind==='pwa'&&query==='(display-mode: standalone)',media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()} as unknown as MediaQueryList)))
 localStorage.setItem('moneysheet:google-accounts:v1',JSON.stringify([{id:'bottom-sheet-user',nickname:'저장한 닉네임',email:'saved@example.com'}]))
 try{
  const a=api({enabled:true,identityEnabled:true,status:'idle',email:null,emailVerificationRequired:false})
  render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={a}/>)
  fireEvent.click(await screen.findByRole('button',{name:'Google 계정으로 계속하기'}))
  expect(await screen.findByRole('dialog',{name:'머니시트에 사용할 계정 선택'})).toBeVisible();expect(screen.getByText('saved@example.com')).toBeVisible();expect(a.start).not.toHaveBeenCalled()
 }finally{localStorage.removeItem('moneysheet:google-accounts:v1');vi.unstubAllGlobals()}
})

it('retries with the selected hint and drops it after cancellation and re-entry',async()=>{
 vi.spyOn(navigator,'userAgent','get').mockReturnValue('iPhone')
 const key='moneysheet:google-accounts:v1'
 localStorage.setItem(key,JSON.stringify([{id:'a',nickname:'Account A',email:'a@example.com'}]))
 try{
  const a=api({enabled:true,identityEnabled:true,status:'idle',email:null,emailVerificationRequired:false})
  vi.mocked(a.start).mockRejectedValue(new Error('offline'))
  render(<GoogleAuthEntry rememberMe onSignupModeChange={vi.fn()} api={a}/>)
  const open=async()=>fireEvent.click(await screen.findByRole('button',{name:'Google 계정으로 계속하기'}))
  await open()
  fireEvent.click(screen.getByRole('button',{name:/Account A/}))
  fireEvent.click(await screen.findByRole('button',{name:'다시 시도'}))
  await waitFor(()=>expect(a.start).toHaveBeenCalledTimes(2))
  for(const call of vi.mocked(a.start).mock.calls)expect(call[0].loginHint).toBe('a@example.com')
  vi.mocked(a.cancel).mockRejectedValueOnce(new Error('cancel offline'))
  await waitFor(()=>expect(screen.getByText('취소')).toBeEnabled())
  fireEvent.click(screen.getByText('취소'))
  await waitFor(()=>expect(a.cancel).toHaveBeenCalledOnce())
  await waitFor(()=>expect(screen.getByText('다시 시도')).toBeEnabled())
  fireEvent.click(screen.getByText('다시 시도'))
  await waitFor(()=>expect(a.start).toHaveBeenCalledTimes(3))
  expect(vi.mocked(a.start).mock.calls[2][0].loginHint).toBe('a@example.com')
  localStorage.removeItem(key)
  await waitFor(()=>expect(screen.getByText('다시 시도')).toBeEnabled())
  fireEvent.click(screen.getByText('다시 시도'))
  await waitFor(()=>expect(a.start).toHaveBeenCalledTimes(4))
  expect(vi.mocked(a.start).mock.calls[3][0]).not.toHaveProperty('loginHint')
  localStorage.setItem(key,JSON.stringify([{id:'a',nickname:'Account A',email:'a@example.com'}]))
  await waitFor(()=>expect(screen.getByText('취소')).toBeEnabled())
  fireEvent.click(screen.getByText('취소'))
  await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  await open()
  fireEvent.click(screen.getByText('다른 Google 계정 사용'))
  fireEvent.click(screen.getByRole('dialog').querySelector('button.primary-button')!)
  await waitFor(()=>expect(a.start).toHaveBeenCalledTimes(5))
  expect(vi.mocked(a.start).mock.calls[4][0]).not.toHaveProperty('loginHint')
 }finally{localStorage.removeItem(key)}
})

it('retains the final deletion dialog if cancelling the server proof fails',async()=>{
 const a=api({enabled:true,status:'reauthenticated',email:'x@example.com',emailVerificationRequired:false});vi.mocked(a.methods).mockResolvedValue({passwordEnabled:false,googleLinked:true,googleEmail:'x@example.com'});vi.mocked(a.cancel).mockRejectedValueOnce(new Error('offline'));render(<GoogleAccountPanel api={a} onPasswordEnabled={vi.fn()}/>);
 fireEvent.click(await screen.findByRole('button',{name:'닫기'}));await screen.findByRole('alert');expect(screen.getByRole('button',{name:'Google 계정 회원 탈퇴'})).toBeVisible();fireEvent.click(screen.getByRole('button',{name:'닫기'}));await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());expect(a.cancel).toHaveBeenCalledTimes(2)
})
it('rejects another user methods response without starting authentication',async()=>{
 const a=api();vi.mocked(a.methods).mockResolvedValue({userId:'other',passwordEnabled:false,googleLinked:true,googleEmail:'other@example.com'});const close=vi.fn();render(<GoogleAccountPanel api={a} deletionOnly onClose={close} onPasswordEnabled={vi.fn()}/>);
 await screen.findByRole('button',{name:'Google 계정 다시 확인'});expect(screen.queryByRole('button',{name:'회원 탈퇴'})).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'닫기'}));expect(close).toHaveBeenCalledOnce();expect(a.start).not.toHaveBeenCalled()
})

it('requires the current password for unlink and preserves it after failure',async()=>{
 const a=api();vi.mocked(a.methods).mockResolvedValue({passwordEnabled:true,googleLinked:true,googleEmail:'linked@example.com'});vi.mocked(a.unlink).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);render(<GoogleAccountPanel api={a} onPasswordEnabled={vi.fn()}/>);
 fireEvent.click(await screen.findByRole('button',{name:'Google 연결 정보'}));fireEvent.click(screen.getByRole('button',{name:'Google 연결 해제'}));const submit=screen.getByRole('button',{name:'연결 해제'});expect(submit).toBeDisabled();const field=screen.getByLabelText('연결 확인 비밀번호');expect(field).toHaveFocus();fireEvent.change(field,{target:{value:'current'}});fireEvent.click(submit);await screen.findByRole('alert');expect(field).toHaveValue('current');fireEvent.click(submit);await waitFor(()=>expect(a.unlink).toHaveBeenCalledTimes(2));expect(auth.logout).toHaveBeenCalled()
})

it('closes before reauthentication without cancelling any server flow',async()=>{
 const a=api(),close=vi.fn()
 vi.mocked(a.methods).mockResolvedValue({userId:'7',passwordEnabled:false,googleLinked:true,googleEmail:'x@example.com'})
 render(<GoogleAccountPanel api={a} deletionOnly onClose={close} onPasswordEnabled={vi.fn()}/>)
 fireEvent.click(await screen.findByRole('button',{name:'취소'}))
 expect(close).toHaveBeenCalledOnce()
 expect(a.cancel).not.toHaveBeenCalled()
 expect(a.start).not.toHaveBeenCalled()
})
it('isolates a failed deletion lookup from the header and retries inside the dialog',async()=>{
 const a=api()
 vi.mocked(a.status).mockRejectedValueOnce(new Error('offline'))
 vi.mocked(a.methods).mockResolvedValue({userId:'7',passwordEnabled:false,googleLinked:true,googleEmail:'x@example.com'})
 render(<GoogleAccountPanel api={a} deletionOnly onPasswordEnabled={vi.fn()}/>)
 const retry=await screen.findByRole('button',{name:'Google 계정 다시 확인'})
 expect(retry.closest('dialog')).toHaveAttribute('open')
 fireEvent.click(retry)
 await screen.findByText('정말로 탈퇴하시겠습니까?')
 expect(screen.getAllByRole('dialog')).toHaveLength(1)
 expect(a.deleteAccount).not.toHaveBeenCalled()
})
