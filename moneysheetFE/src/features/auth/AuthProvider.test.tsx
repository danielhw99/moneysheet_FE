import { acceptSignupDocuments } from '../../test/acceptSignupDocuments'
import { mockDialog } from '../../test/mockDialog'
import { StrictMode } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthProvider'
import AuthScreen from './AuthScreen'
import { setTheme } from '../../theme/theme'
import { ApiError } from '../../api/httpClient'
import type { AuthApi } from './authApi'
mockDialog()
const profile = { id: '1', email: 'user@example.com', nickname: 'User' }
function fakeApi(): AuthApi {
  return { me: vi.fn().mockRejectedValue(new ApiError(401, 'UNAUTHENTICATED', 'login')),
    signup: vi.fn().mockResolvedValue(profile), login: vi.fn().mockResolvedValue(profile),
    requestEmailVerification: vi.fn().mockResolvedValue({ challengeId: '12345678-1234-1234-1234-123456789abc', expiresAt: new Date(Date.now()+600000).toISOString(), resendAfterSeconds: 60 }),
    confirmEmailVerification: vi.fn().mockResolvedValue({ verificationToken: 'A'.repeat(43), expiresAt: new Date(Date.now()+600000).toISOString() }),
    logoutAll:vi.fn().mockResolvedValue(undefined),logout: vi.fn().mockResolvedValue(undefined), uploadAvatar: vi.fn(), deleteAvatar: vi.fn(), updateProfile:vi.fn(),changePassword:vi.fn(),deleteAccount:vi.fn(),resetCsrf: vi.fn(), restoreSession:vi.fn().mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','expired')),onUnauthorized: vi.fn(() => () => {}) }
}
function Probe({ signup = false }: { signup?: boolean }) {
  const auth = useAuth()
  if (auth.initializing) return <p>확인 중</p>
  if (auth.bootstrapError) return <button onClick={auth.retry}>다시 확인</button>
  if (auth.profile) return <><p>{auth.profile.email}</p><button onClick={() => { void auth.logout().catch(() => {}) }}>종료</button></>
  return <AuthScreen signup={signup} go={() => {}} />
}
const start = (api: AuthApi, signup = false) => render(<AuthProvider api={api}><Probe signup={signup} /></AuthProvider>)

it('uses the mascot logo in login and signup with a readable dark-mode variant',async()=>{
 const a=fakeApi(),view=start(a)
 const logo=await screen.findByRole('img',{name:'머니시트 Moneysheet'})
 expect(logo).toHaveAttribute('src',expect.stringContaining('brand/moneysheet-logo.svg'))
 act(()=>setTheme('dark'))
 await waitFor(()=>expect(screen.getByRole('img',{name:'머니시트 Moneysheet'})).toHaveAttribute('src',expect.stringContaining('brand/moneysheet-logo-dark.svg')))
 view.rerender(<AuthProvider api={a}><Probe signup/></AuthProvider>)
 expect(screen.getByRole('img',{name:'머니시트 Moneysheet'})).toBeInTheDocument()
 act(()=>setTheme('light'))
})

describe('real authentication UI', () => {
  it('keeps invalid credential inputs and never navigates to authenticated content', async () => {
    const api = fakeApi(); vi.mocked(api.login).mockRejectedValue(new ApiError(401, 'INVALID_CREDENTIALS', 'bad'))
    start(api); const user = userEvent.setup()
    await user.type(await screen.findByLabelText('이메일'), profile.email)
    await user.type(screen.getByLabelText('비밀번호'), ' wrong password ')
    await user.click(screen.getByRole('button', { name: '로그인' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('이메일 또는 비밀번호')
    expect(screen.getByLabelText('비밀번호')).toHaveValue(' wrong password ')
    expect(api.login).toHaveBeenCalledWith({ email: profile.email, password: ' wrong password ', rememberMe: false })
    expect(screen.queryByText(profile.email)).not.toBeInTheDocument()
  })
  it('requires signup policy and Unicode length, then accepts the signup session without a second login', async () => {
    const api = fakeApi(); start(api, true); const user = userEvent.setup()
    await user.type(await screen.findByLabelText('이메일'), profile.email)
    await user.type(screen.getByLabelText('닉네임'), ' Nick ')
    fireEvent.change(screen.getByLabelText('비밀번호'), { target: { value: '😀'.repeat(9) } })
    acceptSignupDocuments();fireEvent.click(screen.getByRole('checkbox',{name:'만 14세 이상입니다 (필수)'}))
    expect(screen.getByRole('button', { name: '가입하기' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('비밀번호'), { target: { value: '😀'.repeat(15) } })
    fireEvent.change(screen.getByLabelText('비밀번호 확인'), { target: { value: '😀'.repeat(15) } })
    expect(screen.getByRole('button', { name: '가입하기' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: '인증번호 받기' }))
    await user.type(await screen.findByLabelText('인증번호'), '012345')
    await user.click(screen.getByRole('button', { name: '인증번호 확인' }))
    await screen.findByText('이메일 인증이 완료됐어요.')
    await user.click(screen.getByRole('button', { name: '가입하기' }))
    await waitFor(() => expect(api.signup).toHaveBeenCalledWith({ email: profile.email, nickname: 'Nick', password: '😀'.repeat(15), privacyPolicyVersion: '2026-12-01', privacyAgreed: true, termsVersion: '2026-12-01', termsAgreed: true, ageConfirmed: true, verificationToken: 'A'.repeat(43) }))
    expect(api.login).not.toHaveBeenCalled()
    expect(await screen.findByText(profile.email)).toBeInTheDocument()
  })
  it('blocks duplicate submits while login is pending', async () => {
    const api = fakeApi(); let done!: (value: typeof profile) => void
    vi.mocked(api.login).mockImplementation(() => new Promise(resolve => { done = resolve }))
    start(api); const user = userEvent.setup()
    await user.type(await screen.findByLabelText('이메일'), profile.email)
    await user.type(screen.getByLabelText('비밀번호'), 'valid password')
    const form = screen.getByRole('button', { name: '로그인' }).closest('form')!
    fireEvent.submit(form); fireEvent.submit(form)
    expect(api.login).toHaveBeenCalledTimes(1)
    await act(async () => done(profile))
    expect(await screen.findByText(profile.email)).toBeInTheDocument()
  })
  it('restores a session and clears it on unauthorized events', async () => {
    const api = fakeApi(); vi.mocked(api.me).mockResolvedValue(profile)
    let expired!: () => void; vi.mocked(api.onUnauthorized).mockImplementation(listener => { expired = listener; return () => {} })
    start(api); expect(await screen.findByText(profile.email)).toBeInTheDocument()
    act(() => expired())
    expect(await screen.findByLabelText('이메일')).toBeInTheDocument()
    expect(screen.getByText(/로그인이 만료/)).toBeInTheDocument()
  })
  it('ignores a delayed focus response after logout', async () => {
    const api = fakeApi(); let done!: (value: typeof profile) => void
    vi.mocked(api.me).mockResolvedValueOnce(profile).mockImplementationOnce(() => new Promise(resolve => { done = resolve }))
    start(api); await screen.findByText(profile.email)
    fireEvent(window, new Event('focus'))
    await userEvent.click(screen.getByRole('button', { name: '종료' }))
    await screen.findByLabelText('이메일')
    await act(async () => done(profile))
    expect(screen.queryByText(profile.email)).not.toBeInTheDocument()
  })
  it('shows retry after startup network failure instead of a fake session', async () => {
    const api = fakeApi(); vi.mocked(api.me).mockRejectedValueOnce(new ApiError(0, 'NETWORK', 'offline')).mockResolvedValue(profile)
    start(api); await userEvent.click(await screen.findByRole('button', { name: '다시 확인' }))
    expect(await screen.findByText(profile.email)).toBeInTheDocument()
  })

  it('shares overlapping checks and revalidates on the next focus', async () => {
    const api = fakeApi(); let old!: (value: typeof profile) => void
    const other = { ...profile, id: '2', email: 'other@example.com' }
    vi.mocked(api.me).mockResolvedValueOnce(profile)
      .mockImplementationOnce(() => new Promise(resolve => { old = resolve }))
      .mockResolvedValueOnce(other)
    start(api); await screen.findByText(profile.email)
    fireEvent(window, new Event('focus')); fireEvent(window, new Event('focus'))
    expect(api.me).toHaveBeenCalledTimes(2)
    await act(async () => old(profile))
    fireEvent(window, new Event('focus'))
    await screen.findByText(other.email)
    expect(screen.queryByText(profile.email)).not.toBeInTheDocument()
    expect(screen.getByText(other.email)).toBeInTheDocument()
  })

  it('shows server field errors without losing accessible field names or values', async () => {
    const api = fakeApi()
    vi.mocked(api.login).mockRejectedValue(new ApiError(400, 'VALIDATION', 'invalid', [{ field: 'email', message: '이메일을 다시 확인해 주세요.' }]))
    start(api); const user = userEvent.setup()
    await user.type(await screen.findByLabelText('이메일', { exact: true }), profile.email)
    await user.type(screen.getByLabelText('비밀번호'), 'preserved password')
    await user.click(screen.getByRole('button', { name: '로그인' }))
    await screen.findByText('이메일을 다시 확인해 주세요.')
    expect(screen.getByLabelText('이메일', { exact: true })).toHaveValue(profile.email)
  })
  it('shows Retry-After and retains login input without automatically resubmitting', async () => {
    const api = fakeApi(); vi.mocked(api.login).mockRejectedValue(new ApiError(429, 'RATE_LIMITED', 'limited', [], '', 60))
    start(api); const user = userEvent.setup()
    await user.type(await screen.findByLabelText('이메일'), profile.email)
    await user.type(screen.getByLabelText('비밀번호'), 'preserved password')
    await user.click(screen.getByRole('button', { name: '로그인' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('60초')
    expect(api.login).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('비밀번호')).toHaveValue('preserved password')
  })
  it('restores sessions under React StrictMode without a stuck loading screen', async () => {
    const api = fakeApi(); vi.mocked(api.me).mockResolvedValue(profile)
    render(<StrictMode><AuthProvider api={api}><Probe /></AuthProvider></StrictMode>)
    expect(await screen.findByText(profile.email)).toBeInTheDocument()
  })
})

it('validates signup confirmation, Unicode boundaries and original-password edits',async()=>{
 const api=fakeApi();start(api,true);await screen.findByLabelText('이메일');
 const password=screen.getByLabelText('비밀번호'),confirmation=screen.getByLabelText('비밀번호 확인');
 for(const n of [9,10,20,21]){fireEvent.change(password,{target:{value:'😀'.repeat(n)}});fireEvent.blur(password);expect(password).toHaveAttribute('aria-invalid',String(n<10||n>20));}
 fireEvent.change(password,{target:{value:' secure pass! '}});fireEvent.change(confirmation,{target:{value:' secure pass! '}});fireEvent.blur(confirmation);expect(confirmation).toHaveAttribute('aria-invalid','false');
 fireEvent.change(password,{target:{value:'different pass!'}});expect(confirmation).toHaveAttribute('aria-invalid','true');expect(screen.getByRole('button',{name:'가입하기'})).toBeDisabled();
})
it('keeps legacy long passwords available for login',async()=>{
 const api=fakeApi();start(api);await screen.findByLabelText('이메일');fireEvent.change(screen.getByLabelText('이메일'),{target:{value:profile.email}});fireEvent.change(screen.getByLabelText('비밀번호'),{target:{value:'x'.repeat(30)}});fireEvent.click(screen.getByRole('button',{name:'로그인'}));await waitFor(()=>expect(api.login).toHaveBeenCalledWith({email:profile.email,password:'x'.repeat(30),rememberMe:false}));
})
it('preserves signup inputs after nickname conflict and submits only API fields on retry',async()=>{
 const api=fakeApi();vi.mocked(api.signup).mockRejectedValueOnce(new ApiError(409,'CONFLICT','conflict',[{field:'nickname',message:'이미 사용 중인 닉네임입니다.'}]));start(api,true);
 await screen.findByLabelText('이메일');fireEvent.change(screen.getByLabelText('이메일'),{target:{value:profile.email}});fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'Nick'}});
 for(const label of ['비밀번호','비밀번호 확인'])fireEvent.change(screen.getByLabelText(label),{target:{value:' secure pass! '}});
 acceptSignupDocuments();fireEvent.click(screen.getByRole('checkbox',{name:'만 14세 이상입니다 (필수)'}));fireEvent.click(screen.getByRole('button',{name:'인증번호 받기'}));await screen.findByLabelText('인증번호');fireEvent.change(screen.getByLabelText('인증번호'),{target:{value:'012345'}});fireEvent.click(screen.getByRole('button',{name:'인증번호 확인'}));await screen.findByText('이메일 인증이 완료됐어요.');
 fireEvent.click(screen.getByRole('button',{name:'가입하기'}));await screen.findByText('이미 사용 중인 닉네임입니다.');expect(screen.getByLabelText('닉네임')).toHaveAttribute('aria-invalid','true');expect(screen.getByLabelText('비밀번호 확인')).toHaveValue(' secure pass! ');
 fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'Available'}});expect(screen.queryByText('이미 사용 중인 닉네임입니다.')).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'가입하기'}));await waitFor(()=>expect(api.signup).toHaveBeenCalledTimes(2));expect(vi.mocked(api.signup).mock.calls[1][0]).toEqual({email:profile.email,nickname:'Available',password:' secure pass! ',privacyPolicyVersion:'2026-12-01',privacyAgreed:true,termsVersion:'2026-12-01',termsAgreed:true,ageConfirmed:true,verificationToken:'A'.repeat(43)});
})

it('offers an unchecked remember choice and sends its selected value',async()=>{
 const api=fakeApi();start(api);const user=userEvent.setup();
 const choice=await screen.findByRole('checkbox',{name:'로그인 유지'});expect(choice).not.toBeChecked();
 await user.click(choice);await user.type(screen.getByLabelText('이메일'),profile.email);await user.type(screen.getByLabelText('비밀번호'),'valid password');
 await user.click(screen.getByRole('button',{name:'로그인'}));
 await waitFor(()=>expect(api.login).toHaveBeenCalledWith({email:profile.email,password:'valid password',rememberMe:true}));
});
it('waits for restoration before showing authenticated content',async()=>{
 const api=fakeApi();let resolve!: (value:typeof profile)=>void;
 vi.mocked(api.restoreSession).mockImplementation(()=>new Promise(done=>{resolve=done}));
 start(api);await waitFor(()=>expect(api.restoreSession).toHaveBeenCalledTimes(1));
 expect(screen.getByText('확인 중')).toBeInTheDocument();expect(screen.queryByLabelText('이메일')).not.toBeInTheDocument();
 await act(async()=>resolve(profile));expect(await screen.findByText(profile.email)).toBeInTheDocument();
});
it('rechecks me once after a restore conflict without repeating restoration',async()=>{
 const api=fakeApi();vi.mocked(api.me).mockRejectedValueOnce(new ApiError(401,'UNAUTHENTICATED','expired')).mockResolvedValue(profile);
 vi.mocked(api.restoreSession).mockRejectedValue(new ApiError(409,'CONFLICT','parallel'));
 start(api);expect(await screen.findByText(profile.email)).toBeInTheDocument();expect(api.restoreSession).toHaveBeenCalledTimes(1);expect(api.me).toHaveBeenCalledTimes(2);
});
it.each([new ApiError(0,'NETWORK','offline'),new ApiError(500,'INTERNAL_ERROR','server'),new ApiError(429,'RATE_LIMITED','limit',[],'',30)])('keeps restore failures retryable: %s',async error=>{
 const api=fakeApi();vi.mocked(api.restoreSession).mockRejectedValueOnce(error).mockResolvedValue(profile);
 start(api);await userEvent.click(await screen.findByRole('button',{name:'다시 확인'}));
 expect(await screen.findByText(profile.email)).toBeInTheDocument();
});
it('does not discard the current profile when logout fails',async()=>{
 const api=fakeApi();vi.mocked(api.me).mockResolvedValue(profile);vi.mocked(api.logout).mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','failed'));
 start(api);await screen.findByText(profile.email);await userEvent.click(screen.getByRole('button',{name:'종료'}));
 await waitFor(()=>expect(api.logout).toHaveBeenCalledTimes(1));expect(screen.getByText(profile.email)).toBeInTheDocument();
});
it('ignores a delayed restore result after logout',async()=>{
 const api=fakeApi();let resolve!: (value:typeof profile)=>void;
 vi.mocked(api.me).mockResolvedValueOnce(profile).mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','expired'));
 vi.mocked(api.restoreSession).mockImplementation(()=>new Promise(done=>{resolve=done}));
 start(api);await screen.findByText(profile.email);fireEvent(window,new Event('focus'));
 await waitFor(()=>expect(resolve).toBeDefined());await userEvent.click(screen.getByRole('button',{name:'종료'}));await screen.findByLabelText('이메일');
 await act(async()=>resolve(profile));expect(screen.queryByText(profile.email)).not.toBeInTheDocument();
});

it('completes deletion locally and ignores a delayed profile response without any network logout',async()=>{
 const a=fakeApi();vi.mocked(a.me).mockResolvedValueOnce(profile);let resolve!:(value:typeof profile)=>void;
 vi.mocked(a.me).mockImplementationOnce(()=>new Promise(done=>{resolve=done}));
 function DeletionProbe(){const auth=useAuth();return auth.profile?<><p>active profile</p><button onClick={auth.completeAccountDeletion}>finish deletion</button></>:<p>{auth.notice}</p>}
 localStorage.setItem('moneysheet:onboarding:v1:1','done');localStorage.setItem('moneysheet:onboarding:v1:2','done');
 render(<AuthProvider api={a}><DeletionProbe/></AuthProvider>);await screen.findByText('active profile');act(()=>window.dispatchEvent(new Event('focus')));await waitFor(()=>expect(resolve).toBeDefined());fireEvent.click(screen.getByRole('button',{name:'finish deletion'}));
 expect(screen.getByText('회원 탈퇴가 완료됐어요.')).toBeInTheDocument();expect(localStorage.getItem('moneysheet:onboarding:v1:1')).toBeNull();expect(localStorage.getItem('moneysheet:onboarding:v1:2')).toBe('done');expect(a.logout).not.toHaveBeenCalled();
 await act(async()=>resolve(profile));expect(screen.queryByText('active profile')).not.toBeInTheDocument();expect(a.resetCsrf).toHaveBeenCalled()
})


it('marks bootstrap and hidden-to-visible reentry but not focus or online as app entry',async()=>{
 const api=fakeApi();vi.mocked(api.me).mockResolvedValue(profile);start(api);await screen.findByText(profile.email)
 expect(api.me).toHaveBeenNthCalledWith(1,{entry:true})
 fireEvent(window,new Event('focus'));await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(2));expect(api.me).toHaveBeenLastCalledWith({entry:false})
 fireEvent(window,new Event('online'));await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(3));expect(api.me).toHaveBeenLastCalledWith({entry:false})
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});fireEvent(document,new Event('visibilitychange'))
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});fireEvent(document,new Event('visibilitychange'))
 await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(4));expect(api.me).toHaveBeenLastCalledWith({entry:true})
 fireEvent(document,new Event('visibilitychange'));expect(api.me).toHaveBeenCalledTimes(4)
})


it('does not lose reentry when a plain focus check is already in flight',async()=>{
 const api=fakeApi();let done!:(value:typeof profile)=>void
 vi.mocked(api.me).mockResolvedValueOnce(profile).mockImplementationOnce(()=>new Promise(resolve=>{done=resolve})).mockResolvedValue(profile)
 start(api);await screen.findByText(profile.email);fireEvent(window,new Event('focus'));await waitFor(()=>expect(done).toBeDefined())
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});fireEvent(document,new Event('visibilitychange'))
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});fireEvent(document,new Event('visibilitychange'))
 await act(async()=>done(profile));await waitFor(()=>expect(api.me).toHaveBeenCalledTimes(3));expect(api.me).toHaveBeenLastCalledWith({entry:true})
})

it('consumes a pending entry only once after the app hides again before a focus response',async()=>{
 const api=fakeApi();let done!:(value:typeof profile)=>void
 vi.mocked(api.me).mockResolvedValueOnce(profile).mockImplementationOnce(()=>new Promise(resolve=>{done=resolve})).mockResolvedValue(profile)
 start(api);await screen.findByText(profile.email);fireEvent(window,new Event('focus'));await waitFor(()=>expect(done).toBeDefined())
 for(const state of ['hidden','visible','hidden']){Object.defineProperty(document,'visibilityState',{configurable:true,value:state});fireEvent(document,new Event('visibilitychange'))}
 await act(async()=>done(profile));expect(api.me).toHaveBeenCalledTimes(2)
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});fireEvent(document,new Event('visibilitychange'))
 await act(async()=>{});expect(api.me).toHaveBeenCalledTimes(3);expect(api.me).toHaveBeenLastCalledWith({entry:true})
})

it('clears an expired session on reentry and does not retry on another visibility event',async()=>{
 const api=fakeApi()
 vi.mocked(api.me).mockResolvedValueOnce(profile)
 start(api)
 await screen.findByText(profile.email)
 const visibility=async(value:string)=>{
  Object.defineProperty(document,'visibilityState',{configurable:true,value})
  await act(async()=>{fireEvent(document,new Event('visibilitychange'))})
 }
 await visibility('hidden')
 await visibility('visible')
 expect(api.me).toHaveBeenCalledTimes(2)
 expect(screen.queryByText(profile.email)).not.toBeInTheDocument()
 await visibility('hidden')
 await visibility('visible')
 expect(api.me).toHaveBeenCalledTimes(2)
})
