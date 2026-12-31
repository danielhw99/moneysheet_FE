import {fireEvent,render,screen,within} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import SignupConsentDialog from '../auth/SignupConsentDialog'
import LegalNoticeDialog from './LegalNoticeDialog'
mockDialog()
function reachEnd(dialog:HTMLElement){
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


it('passes all three explicit consents without requiring document viewing',()=>{
 const onContinue=vi.fn()
 render(<SignupConsentDialog disabled={false} onClose={vi.fn()} onContinue={onContinue}/>)
 const next=screen.getByRole('button',{name:'동의하고 계속하기'})
 expect(next).toBeDisabled()
 fireEvent.click(screen.getByRole('checkbox',{name:'모두 동의합니다'}))
 fireEvent.click(screen.getByRole('checkbox',{name:/만 14세/}))
 expect(next).toBeDisabled()
 fireEvent.click(screen.getByRole('checkbox',{name:/만 14세/}));fireEvent.click(next)
 expect(onContinue).toHaveBeenCalledExactlyOnceWith({termsAgreed:true,privacyAgreed:true,ageConfirmed:true})
})
