import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { mockDialog } from '../../test/mockDialog'
import AuthScreen from '../auth/AuthScreen'
import LegalNoticeDialog from './LegalNoticeDialog'

const auth=vi.hoisted(()=>({busy:false,notice:'',signup:vi.fn().mockResolvedValue({})}))
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>auth,authErrorMessage:()=>''}))
vi.mock('../auth/EmailVerificationFields',()=>({default:({onVerified}:{onVerified:(token:string)=>void})=><button type="button" onClick={()=>onVerified('A'.repeat(43))}>verify</button>}))
mockDialog()

function reachEnd(dialog:HTMLElement) {
 const content=within(dialog).getByLabelText(/본문$/)
 Object.defineProperties(content,{clientHeight:{configurable:true,value:200},scrollHeight:{configurable:true,value:1000},scrollTop:{configurable:true,value:800}})
 fireEvent.scroll(content)
}
it('requires reaching the end before explicit consent and blocks consent when disabled',()=>{
 const onAgree=vi.fn(),onClose=vi.fn()
 const view=render(<LegalNoticeDialog kind="terms" onClose={onClose} onAgree={onAgree}/>)
 const confirm=screen.getByRole('button',{name:'확인하고 동의'})
 expect(confirm).toBeDisabled()
 fireEvent.click(confirm);expect(onAgree).not.toHaveBeenCalled()
 reachEnd(screen.getByRole('dialog'))
 expect(confirm).toBeEnabled()
 view.rerender(<LegalNoticeDialog kind="terms" onClose={onClose} onAgree={onAgree} disabled/>)
 fireEvent.click(confirm);expect(onAgree).not.toHaveBeenCalled()
 view.rerender(<LegalNoticeDialog kind="terms" onClose={onClose} onAgree={onAgree}/>)
 fireEvent.click(confirm);expect(onAgree).toHaveBeenCalledTimes(1)
})
it('preserves input and only enables signup after both documents are explicitly accepted',async()=>{
 const go=vi.fn();render(<AuthScreen signup go={go}/>)
 for(const [label,value] of [['이메일','person@example.com'],['닉네임','test'],['비밀번호','password1234'],['비밀번호 확인','password1234']])fireEvent.change(screen.getByLabelText(label),{target:{value}})
 fireEvent.click(screen.getByRole('button',{name:'verify'}))
 const terms=screen.getByRole('checkbox',{name:/이용약관/}),privacy=screen.getByRole('checkbox',{name:/개인정보처리방침/}),submit=screen.getByRole('button',{name:'가입하기'})
 expect(submit).toBeDisabled()
 fireEvent.click(terms)
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'닫기'}))
 expect(terms).not.toBeChecked()
 fireEvent.click(screen.getByRole('link',{name:'이용약관'}))
 reachEnd(screen.getByRole('dialog'))
 fireEvent.click(screen.getByRole('button',{name:'확인하고 동의'}))
 expect(terms).toBeChecked();expect(privacy).not.toBeChecked();expect(submit).toBeDisabled()
 fireEvent.submit(submit.closest('form')!);expect(auth.signup).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('link',{name:'개인정보처리방침'}))
 expect(screen.getByRole('button',{name:'확인하고 동의'})).toBeDisabled()
 reachEnd(screen.getByRole('dialog'))
 fireEvent.click(screen.getByRole('button',{name:'확인하고 동의'}))
 expect(privacy).toBeChecked();expect(submit).toBeEnabled()
 expect(screen.getByLabelText('이메일')).toHaveValue('person@example.com')
 fireEvent.click(terms);expect(terms).not.toBeChecked();expect(submit).toBeDisabled()
 fireEvent.click(terms);reachEnd(screen.getByRole('dialog'));fireEvent.click(screen.getByRole('button',{name:'확인하고 동의'}))
 fireEvent.click(submit)
 await waitFor(()=>expect(auth.signup).toHaveBeenCalledWith(expect.objectContaining({privacyPolicyVersion:'v1',privacyAgreed:true})))
 expect(go).toHaveBeenCalledWith('login')
})

it('allows a short document without scrolling and resets completion for a different document',()=>{
 const onAgree=vi.fn(),onClose=vi.fn()
 const view=render(<LegalNoticeDialog kind="terms" onClose={onClose} onAgree={onAgree}/>)
 const content=screen.getByLabelText(/본문$/)
 Object.defineProperties(content,{clientHeight:{configurable:true,value:500},scrollHeight:{configurable:true,value:500},scrollTop:{configurable:true,value:0}})
 fireEvent(window,new Event('resize'))
 expect(screen.getByRole('button',{name:'확인하고 동의'})).toBeEnabled()
 view.rerender(<LegalNoticeDialog kind="privacy" onClose={onClose} onAgree={onAgree}/>)
 expect(screen.getByRole('button',{name:'확인하고 동의'})).toBeDisabled()
})
