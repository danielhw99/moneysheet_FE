import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {ApiError} from '../../api/httpClient'
import {AuthProvider,useAuth,authErrorMessage} from './AuthProvider'
import {SignupNotSentError,type AuthApi,type SignupInput} from './authApi'
import {useState} from 'react'
const profile={id:'1',email:'person@example.com',nickname:'Person'}
const input:SignupInput={email:profile.email,password:'password1234',nickname:profile.nickname,termsAgreed:true,termsVersion:'2026-12-01',privacyAgreed:true,privacyPolicyVersion:'2026-12-01',ageConfirmed:true,verificationToken:'A'.repeat(43)}
function apiFixture():AuthApi{return {me:vi.fn().mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','login')),restoreSession:vi.fn().mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','login')),signup:vi.fn().mockResolvedValue(profile),login:vi.fn(),logoutAll:vi.fn().mockResolvedValue(undefined),logout:vi.fn(),requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn(),updateProfile:vi.fn(),uploadAvatar:vi.fn().mockResolvedValue({...profile,avatarUrl:'/api/v1/me/avatar?v='+'a'.repeat(32)}),deleteAvatar:vi.fn(),changePassword:vi.fn(),deleteAccount:vi.fn(),resetCsrf:vi.fn(),onUnauthorized:vi.fn(()=>()=>{})}}
function Probe({photo=false}:{photo?:boolean}){const auth=useAuth(),[error,setError]=useState('');if(auth.initializing)return <p>loading</p>;return <>{auth.profile?<p>{auth.profile.email}</p>:<button onClick={()=>void auth.signup(input,photo?new File(['image'],'photo.png',{type:'image/png'}):undefined).catch(error=>setError(authErrorMessage(error)))}>signup</button>}<p role="status">{auth.notice||error}</p></>}
async function start(api:AuthApi,photo=false){render(<AuthProvider api={api}><Probe photo={photo}/></AuthProvider>);await screen.findByRole('button',{name:'signup'})}
it('accepts the signup response as a new session after optional photo upload',async()=>{
 const api=apiFixture();await start(api,true);fireEvent.click(screen.getByRole('button',{name:'signup'}));await screen.findByText(profile.email)
 expect(api.signup).toHaveBeenCalledTimes(1);expect(api.login).not.toHaveBeenCalled();expect(api.uploadAvatar).toHaveBeenCalledTimes(1);expect(api.resetCsrf).toHaveBeenCalled()
})
it('keeps the created session and explains a photo-only failure without repeating signup',async()=>{
 const api=apiFixture();vi.mocked(api.uploadAvatar).mockRejectedValue(new ApiError(500,'SERVER','photo'));await start(api,true);fireEvent.click(screen.getByRole('button',{name:'signup'}));await screen.findByText(profile.email)
 expect(screen.getByRole('status')).toHaveTextContent('사진은 저장하지 못했으니');expect(api.signup).toHaveBeenCalledTimes(1)
})
it('reconciles an uncertain signup through me and never repeats the signup write',async()=>{
 const api=apiFixture();await start(api);vi.mocked(api.signup).mockRejectedValue(new ApiError(0,'NETWORK','lost'));vi.mocked(api.me).mockResolvedValue(profile)
 fireEvent.click(screen.getByRole('button',{name:'signup'}));await screen.findByText(profile.email);expect(api.signup).toHaveBeenCalledTimes(1);expect(api.me).toHaveBeenCalledTimes(2);expect(api.login).not.toHaveBeenCalled()
})
it.each(['unauthenticated','other-account'] as const)('offers login recovery when signup reconciliation is %s',async mode=>{
 const api=apiFixture();await start(api);vi.mocked(api.signup).mockRejectedValue(new ApiError(500,'SERVER','lost'));if(mode==='other-account')vi.mocked(api.me).mockResolvedValue({...profile,email:'other@example.com'})
 fireEvent.click(screen.getByRole('button',{name:'signup'}));await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('재가입하지 말고 이메일로 로그인'))
 expect(screen.queryByText(profile.email)).not.toBeInTheDocument();expect(api.signup).toHaveBeenCalledTimes(1)
})
it('keeps validation failures in the form without probing or uploading a photo',async()=>{
 const api=apiFixture();await start(api,true);vi.mocked(api.signup).mockRejectedValue(new ApiError(409,'CONFLICT','nickname'))
 fireEvent.click(screen.getByRole('button',{name:'signup'}));await waitFor(()=>expect(screen.getByRole('status')).not.toBeEmptyDOMElement());expect(api.me).toHaveBeenCalledTimes(1);expect(api.uploadAvatar).not.toHaveBeenCalled()
})
it('does not accept a session rejected by the photo endpoint',async()=>{
 const api=apiFixture();vi.mocked(api.uploadAvatar).mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','expired'));await start(api,true);fireEvent.click(screen.getByRole('button',{name:'signup'}));await waitFor(()=>expect(screen.getByRole('status')).toHaveTextContent('재가입하지 말고 이메일로 로그인'));expect(screen.queryByText(profile.email)).not.toBeInTheDocument()
})


it('permits retry when signup was never sent instead of entering reconciliation',async()=>{
 const api=apiFixture();await start(api)
 vi.mocked(api.signup).mockRejectedValueOnce(new SignupNotSentError(new ApiError(0,'NETWORK','offline'))).mockResolvedValue(profile)
 fireEvent.click(screen.getByRole('button',{name:'signup'}));await waitFor(()=>expect(screen.getByRole('status')).not.toBeEmptyDOMElement())
 expect(screen.getByRole('status')).not.toHaveTextContent('재가입하지 말고')
 expect(api.me).toHaveBeenCalledTimes(1)
 fireEvent.click(screen.getByRole('button',{name:'signup'}));await screen.findByText(profile.email)
 expect(api.signup).toHaveBeenCalledTimes(2)
})
