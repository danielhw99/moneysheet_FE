import {fireEvent,render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import EmailChangeScreen from './EmailChangeScreen'
const state=vi.hoisted(()=>({methods:vi.fn(),status:vi.fn()}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({profile:{id:'1',email:'old@example.com'}})}))
vi.mock('../auth/googleApi',()=>({googleApi:state}))
it('shows the address and password flow, permits editing and returns without submission',async()=>{
 state.status.mockResolvedValue({enabled:false})
 const back=vi.fn()
 render(<EmailChangeScreen onBack={back}/>)
 expect(await screen.findByText(/현재 비밀번호로/)).toBeInTheDocument()
 expect(screen.getByText('old@example.com')).toBeInTheDocument()
 fireEvent.change(screen.getByRole('textbox',{name:'새 이메일 주소'}),{target:{value:'new@example.com'}})
 expect(screen.getByRole('textbox')).toHaveValue('new@example.com')
 expect(screen.getByRole('button',{name:'인증번호 받기'})).toBeDisabled()
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(back).toHaveBeenCalledOnce()
})
it('retries failed methods lookup and shows the Google-only route',async()=>{
 state.status.mockRejectedValueOnce(new Error()).mockResolvedValue({enabled:true})
 state.methods.mockResolvedValue({userId:'1',passwordEnabled:false})
 render(<EmailChangeScreen onBack={()=>{}}/>)
 expect(await screen.findByRole('alert')).toHaveTextContent('로그인 방법을 확인하지 못했어요.')
 fireEvent.click(screen.getByRole('button',{name:'다시 시도'}))
 expect(await screen.findByText(/연결된 Google 계정으로/)).toBeInTheDocument()
 expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
