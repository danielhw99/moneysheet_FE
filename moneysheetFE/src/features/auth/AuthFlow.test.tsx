import {mockDialog} from '../../test/mockDialog'
import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import AuthFlow from './AuthFlow'
import {setTheme} from '../../theme/theme'
mockDialog()
const auth=vi.hoisted(()=>({busy:false,notice:''}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth}))
vi.mock('./EmailSignupScreen',()=>({emptyEmailSignupDraft:{email:'',password:'',confirmation:'',verificationToken:'',verificationExpiresAt:''},default:({draft,onChange}:{draft:{email:string};onChange:(value:{email:string})=>void})=> <section aria-label="signup form"><input aria-label="signup email" value={draft.email} onChange={event=>onChange({...draft,email:event.target.value})}/></section>}))
vi.mock('./LoginChoiceScreen',()=>({default:({onEmail,onSignup}:{onEmail:()=>void;onSignup:()=>void})=><section aria-label="login choice"><button onClick={onEmail}>email choice</button><button onClick={onSignup}>signup choice</button></section>}))
vi.mock('./EmailLoginScreen',()=>({default:({onSignup,onForgot}:{onSignup:()=>void;onForgot:(email:string)=>void})=><section aria-label="login form"><button onClick={onSignup}>switch form</button><button onClick={()=>onForgot('person@example.com')}>forgot</button></section>}))
vi.mock('./SignupConsentDialog',()=>({default:({onClose,onContinue}:{onClose:()=>void;onContinue:(value:unknown)=>void})=><section aria-label="signup consent"><button onClick={onClose}>cancel consent</button><button onClick={()=>onContinue({termsAgreed:true,privacyAgreed:true,ageConfirmed:true})}>accept consent</button></section>}))
beforeEach(()=>{auth.busy=false;auth.notice='';window.history.replaceState(null,'','/');setTheme('light')})
afterEach(()=>{setTheme('light');window.history.replaceState(null,'','/')})
it.each(['signup','login'])('returns from %s to the initial signup/login choice',async entry=>{
 render(<AuthFlow/>)
 if(entry==='signup'){fireEvent.click(screen.getByRole('button',{name:'회원가입'}));fireEvent.click(screen.getByRole('button',{name:'accept consent'}))}
 else fireEvent.click(screen.getByRole('button',{name:'로그인'}))
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))})
 expect(screen.getByRole('main',{name:'머니시트 시작'})).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'회원가입'})).toBeInTheDocument();expect(screen.getByRole('button',{name:'로그인'})).toBeInTheDocument();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('returns through email login and login choice before requesting exit on system Back',async()=>{
 render(<AuthFlow/>);fireEvent.click(screen.getByRole('button',{name:'로그인'}));fireEvent.click(screen.getByRole('button',{name:'email choice'}))
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))});expect(screen.getByRole('region',{name:'login choice'})).toBeInTheDocument()
 await act(async()=>window.dispatchEvent(new PopStateEvent('popstate')));expect(screen.getByRole('main',{name:'머니시트 시작'})).toBeInTheDocument()
 act(()=>window.dispatchEvent(new PopStateEvent('popstate')));expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeInTheDocument()
})
it('blocks entry and backward navigation while authentication is pending',()=>{
 const view=render(<AuthFlow/>);auth.busy=true;view.rerender(<AuthFlow/>);expect(screen.getByRole('button',{name:'로그인'})).toBeDisabled();expect(screen.getByRole('button',{name:'회원가입'})).toBeDisabled();
 auth.busy=false;view.rerender(<AuthFlow/>);fireEvent.click(screen.getByRole('button',{name:'로그인'}));auth.busy=true;view.rerender(<AuthFlow/>);expect(screen.getByRole('button',{name:'뒤로가기'})).toBeDisabled()
})
it.each(['login','account'])('preserves Google callback entry for %s',value=>{
 window.history.replaceState(null,'','/?google='+value);render(<AuthFlow/>);expect(screen.getByRole('region',{name:'login choice'})).toBeInTheDocument();expect(screen.queryByRole('main',{name:'머니시트 시작'})).not.toBeInTheDocument()
})
it('keeps authentication notices reachable and uses the existing dark logo',()=>{
 auth.notice='로그인이 만료됐어요.';const view=render(<AuthFlow/>);expect(screen.getByRole('region',{name:'login form'})).toBeInTheDocument();view.unmount();auth.notice='';render(<AuthFlow/>);
 act(()=>setTheme('dark'));expect(screen.getByRole('img')).toHaveAttribute('src',expect.stringContaining('moneysheet-logo-dark.svg'))
})

it('warns about an active Android signup draft without changing header navigation',async()=>{
 const ua=vi.spyOn(navigator,'userAgent','get').mockReturnValue('Android')
 try{
  render(<AuthFlow/>)
  fireEvent.click(screen.getByRole('button',{name:'회원가입'}));fireEvent.click(screen.getByText('accept consent'))
  fireEvent.change(screen.getByLabelText('signup email'),{target:{value:'draft@example.com'}})
  act(()=>window.dispatchEvent(new PopStateEvent('popstate')))
  expect(screen.getByRole('dialog')).toHaveTextContent('저장하지 않은 변경사항은 사라집니다.')
  fireEvent.click(screen.getByRole('button',{name:'계속 사용'}))
  expect(screen.getByLabelText('signup email')).toHaveValue('draft@example.com')
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'뒤로가기'})))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 }finally{ua.mockRestore()}
})

it('opens email recovery with the login address and returns to the email form',async()=>{
 render(<AuthFlow/>)
 fireEvent.click(screen.getByRole('button',{name:'로그인'}));fireEvent.click(screen.getByRole('button',{name:'email choice'}));fireEvent.click(screen.getByRole('button',{name:'forgot'}))
 expect(screen.getByRole('heading',{name:'비밀번호 찾기'})).toBeVisible()
 expect(screen.getByLabelText('이메일 주소')).toHaveValue('person@example.com')
 expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled()
 fireEvent.change(screen.getByLabelText('이메일 주소'),{target:{value:'edited@example.com'}})
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'뒤로가기'})))
 expect(screen.getByRole('region',{name:'login form'})).toBeVisible()
 expect(screen.queryByRole('heading',{name:'비밀번호 찾기'})).toBeNull()
})
