import {mockDialog} from '../../test/mockDialog'
import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import AuthFlow from './AuthFlow'
import {setTheme} from '../../theme/theme'
mockDialog()
const auth=vi.hoisted(()=>({busy:false,notice:''}))
vi.mock('./AuthProvider',()=>({useAuth:()=>auth}))
vi.mock('./EmailSignupScreen',()=>({emptyEmailSignupDraft:{email:'',password:'',confirmation:'',verificationToken:'',verificationExpiresAt:''},default:()=> <section aria-label="signup form"/>}))
vi.mock('./LoginChoiceScreen',()=>({default:({onEmail,onSignup}:{onEmail:()=>void;onSignup:()=>void})=><section aria-label="login choice"><button onClick={onEmail}>email choice</button><button onClick={onSignup}>signup choice</button></section>}))
vi.mock('./EmailLoginScreen',()=>({default:({onSignup}:{onSignup:()=>void})=><section aria-label="login form"><button onClick={onSignup}>switch form</button></section>}))
vi.mock('./SignupConsentDialog',()=>({default:({onClose,onContinue}:{onClose:()=>void;onContinue:(value:unknown)=>void})=><section aria-label="signup consent"><button onClick={onClose}>cancel consent</button><button onClick={()=>onContinue({termsAgreed:true,privacyAgreed:true,ageConfirmed:true})}>accept consent</button></section>}))
beforeEach(()=>{auth.busy=false;auth.notice='';window.history.replaceState(null,'','/');setTheme('light')})
afterEach(()=>{setTheme('light');window.history.replaceState(null,'','/')})
it.each(['signup','login'])('retains %s and shows the exit Toast on header Back',async entry=>{
 render(<AuthFlow/>)
 if(entry==='signup'){fireEvent.click(screen.getByRole('button',{name:'회원가입'}));fireEvent.click(screen.getByRole('button',{name:'accept consent'}))}
 else fireEvent.click(screen.getByRole('button',{name:'로그인'}))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'뒤로가기'})))
 expect(screen.getByRole('region',{name:entry==='signup'?'signup form':'login choice'})).toBeInTheDocument()
 expect(screen.getByRole('status')).toHaveTextContent('한 번 더 누르면 종료됩니다')
 expect(screen.queryByRole('main',{name:'머니시트 시작'})).not.toBeInTheDocument()
})
it('shares email login header and system Back without returning to login choice',async()=>{
 const close=vi.spyOn(window,'close').mockImplementation(()=>{})
 render(<AuthFlow/>);fireEvent.click(screen.getByRole('button',{name:'로그인'}));fireEvent.click(screen.getByRole('button',{name:'email choice'}))
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(screen.getByRole('region',{name:'login form'})).toBeInTheDocument()
 await act(async()=>window.dispatchEvent(new PopStateEvent('popstate')))
 expect(close).toHaveBeenCalledOnce();expect(screen.getByRole('region',{name:'login form'})).toBeInTheDocument()
 close.mockRestore()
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
