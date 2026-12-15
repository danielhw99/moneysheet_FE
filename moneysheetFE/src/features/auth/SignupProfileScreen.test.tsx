import {useState} from 'react'
import {fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {ApiError} from '../../api/httpClient'
import SignupProfileScreen from './SignupProfileScreen'
const auth=vi.hoisted(()=>({busy:false,signup:vi.fn()}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth,authErrorMessage:(error:Error)=>error.message}))
beforeEach(()=>{auth.busy=false;auth.signup.mockReset();auth.signup.mockResolvedValue(undefined);vi.stubGlobal('URL',class extends URL {static createObjectURL=vi.fn(()=> 'blob:preview');static revokeObjectURL=vi.fn()})})
afterEach(()=>vi.unstubAllGlobals())
const draft={email:'Person@example.com',password:'password1234',confirmation:'password1234',verificationToken:'A'.repeat(43),verificationExpiresAt:new Date(Date.now()+600000).toISOString()}
function Harness({onLogin=vi.fn(),onReverify=vi.fn()}:{onLogin?:()=>void;onReverify?:()=>void}){const [nickname,setNickname]=useState(''),[file,setFile]=useState<File|null>(null);return <SignupProfileScreen draft={draft} consent={{termsAgreed:true,privacyAgreed:true,ageConfirmed:true}} nickname={nickname} setNickname={setNickname} file={file} setFile={setFile} onLogin={onLogin} onReverify={onReverify}/>}
it('requires a valid nickname and submits the optional photo only once while pending',async()=>{
 let finish!:()=>void;auth.signup.mockImplementation(()=>new Promise<void>(resolve=>{finish=resolve}));render(<Harness/>);const submit=screen.getByRole('button',{name:'가입 완료'})
 expect(submit).toBeDisabled();fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'😀'.repeat(51)}});expect(submit).toBeDisabled();fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:' Nick '}})
 const file=new File(['image'],'photo.png',{type:'image/png'});fireEvent.change(screen.getByLabelText('프로필 사진 파일'),{target:{files:[file]}})
 expect(screen.getByRole('img',{name:'프로필 사진'})).toHaveAttribute('src','blob:preview')
 fireEvent.submit(submit.closest('form')!);fireEvent.submit(submit.closest('form')!);expect(auth.signup).toHaveBeenCalledTimes(1)
 expect(auth.signup).toHaveBeenCalledWith(expect.objectContaining({email:'person@example.com',nickname:'Nick',password:draft.password,termsAgreed:true,privacyAgreed:true,ageConfirmed:true}),file);finish()
})
it('validates photo type and size before signup and allows removing the selection',()=>{
 render(<Harness/>);const input=screen.getByLabelText('프로필 사진 파일')
 fireEvent.change(input,{target:{files:[new File(['bad'],'file.svg',{type:'image/svg+xml'})]}});expect(screen.getByRole('alert')).toHaveTextContent('JPEG 또는 PNG')
 const large=new File([new Uint8Array(5*1024*1024+1)],'large.png',{type:'image/png'});fireEvent.change(input,{target:{files:[large]}});expect(screen.getByRole('alert')).toHaveTextContent('5MiB')
 fireEvent.change(input,{target:{files:[new File(['image'],'photo.png',{type:'image/png'})]}});expect(screen.queryByRole('alert')).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'선택한 사진 삭제'}));expect(screen.getByRole('img',{name:'기본 프로필'})).toBeInTheDocument();expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview')
})
it('preserves a nickname conflict for correction without navigating away',async()=>{
 auth.signup.mockRejectedValueOnce(new ApiError(409,'CONFLICT','conflict',[{field:'nickname',message:'이미 사용 중인 닉네임입니다.'}]))
 render(<Harness/>);fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'Taken'}});fireEvent.click(screen.getByRole('button',{name:'가입 완료'}));await screen.findByText('이미 사용 중인 닉네임입니다.');expect(screen.getByLabelText('닉네임')).toHaveValue('Taken');fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'Available'}});expect(screen.queryByText('이미 사용 중인 닉네임입니다.')).not.toBeInTheDocument()
})
it('locks signup after an uncertain result and sends the user to login',async()=>{
 const onLogin=vi.fn();auth.signup.mockRejectedValueOnce(new ApiError(0,'SIGNUP_LOGIN_REQUIRED','recover'));render(<Harness onLogin={onLogin}/>);fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'Name'}});fireEvent.click(screen.getByRole('button',{name:'가입 완료'}));const login=await screen.findByRole('button',{name:'이메일 로그인으로 계속'});expect(screen.queryByRole('button',{name:'가입 완료'})).not.toBeInTheDocument();expect(screen.getByLabelText('닉네임')).toBeDisabled();fireEvent.click(login);expect(onLogin).toHaveBeenCalledTimes(1);expect(auth.signup).toHaveBeenCalledTimes(1)
})
it('returns to email verification when the server rejects its proof',async()=>{
 const onReverify=vi.fn();auth.signup.mockRejectedValueOnce(new ApiError(400,'VALIDATION','expired',[{field:'verificationToken',message:'expired'}]));render(<Harness onReverify={onReverify}/>);fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'Name'}});fireEvent.click(screen.getByRole('button',{name:'가입 완료'}));await waitFor(()=>expect(onReverify).toHaveBeenCalledTimes(1))
})

it('offers re-verification for missing and expired verification while blocking signup',()=>{
 const onReverify=vi.fn()
 const props={consent:{termsAgreed:true,privacyAgreed:true,ageConfirmed:true},nickname:'Kept',setNickname:vi.fn(),file:null,setFile:vi.fn(),onReverify,onLogin:vi.fn()}
 const view=render(<SignupProfileScreen {...props} draft={{...draft,verificationExpiresAt:new Date(Date.now()-1000).toISOString()}}/> )
 expect(screen.getByRole('button',{name:'가입 완료'})).toBeDisabled()
 fireEvent.click(screen.getByRole('button',{name:'이메일 재인증'}));expect(onReverify).toHaveBeenCalledOnce()
 view.rerender(<SignupProfileScreen {...props} draft={{...draft,verificationToken:''}}/>)
 expect(screen.getByRole('button',{name:'이메일 재인증'})).toBeEnabled()
 expect(auth.signup).not.toHaveBeenCalled()
})
