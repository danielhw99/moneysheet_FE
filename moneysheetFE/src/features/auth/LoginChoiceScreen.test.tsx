import {fireEvent,render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import LoginChoiceScreen from './LoginChoiceScreen'
vi.mock('./AuthProvider',()=>({useAuth:()=>({busy:false,notice:''})}))
vi.mock('./GoogleAuthEntry',()=>({default:({buttonLabel}:{buttonLabel:string})=><button>{buttonLabel}</button>}))
it('offers email and Google login with account registration',()=>{const onEmail=vi.fn(),onSignup=vi.fn();render(<LoginChoiceScreen onEmail={onEmail} onSignup={onSignup}/>);fireEvent.click(screen.getByRole('button',{name:'메일주소로 로그인'}));expect(onEmail).toHaveBeenCalledTimes(1);expect(screen.getByRole('button',{name:'Google로 로그인'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'계정 등록'}));expect(onSignup).toHaveBeenCalledTimes(1)})
