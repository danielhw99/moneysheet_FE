import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import AuthFlow from './AuthFlow'
import {setTheme} from '../../theme/theme'
const auth=vi.hoisted(()=>({busy:false,notice:''}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth}))
vi.mock('./EmailSignupScreen',()=>({emptyEmailSignupDraft:{email:'',password:'',confirmation:'',verificationToken:'',verificationExpiresAt:''},default:()=> <section aria-label="signup form"/>}))
vi.mock('./LoginChoiceScreen',()=>({default:({onEmail,onSignup}:{onEmail:()=>void;onSignup:()=>void})=><section aria-label="login choice"><button onClick={onEmail}>email choice</button><button onClick={onSignup}>signup choice</button></section>}))
vi.mock('./AuthScreen',()=>({default:({signup,go}:{signup:boolean;go:(screen:'login'|'signup')=>void})=><section aria-label={signup?'signup form':'login form'}><button onClick={()=>go(signup?'login':'signup')}>switch form</button></section>}))
vi.mock('./SignupConsentDialog',()=>({default:({onClose,onContinue}:{onClose:()=>void;onContinue:(value:unknown)=>void})=><section aria-label="signup consent"><button onClick={onClose}>cancel consent</button><button onClick={()=>onContinue({termsAgreed:true,privacyAgreed:true,ageConfirmed:true})}>accept consent</button></section>}))
beforeEach(()=>{auth.busy=false;auth.notice='';window.history.replaceState(null,'','/');setTheme('light')})
afterEach(()=>{setTheme('light');window.history.replaceState(null,'','/')})
it('starts with only the brand and two entry actions and permits returning from either form',()=>{
 render(<AuthFlow/>);expect(screen.getByRole('heading',{name:'머니시트 Moneysheet'})).toBeInTheDocument();expect(screen.getAllByRole('button')).toHaveLength(2);
 fireEvent.click(screen.getByRole('button',{name:'회원가입'}));expect(screen.queryByRole('region',{name:'signup form'})).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'cancel consent'}));expect(screen.getByRole('main',{name:'머니시트 시작'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'회원가입'}));fireEvent.click(screen.getByRole('button',{name:'accept consent'}));expect(screen.getByRole('region',{name:'signup form'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}));
 fireEvent.click(screen.getByRole('button',{name:'로그인'}));expect(screen.getByRole('region',{name:'login choice'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'email choice'}));expect(screen.getByRole('region',{name:'login form'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'switch form'}));expect(screen.queryByRole('region',{name:'signup form'})).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'accept consent'}));expect(screen.getByRole('region',{name:'signup form'})).toBeInTheDocument()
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
