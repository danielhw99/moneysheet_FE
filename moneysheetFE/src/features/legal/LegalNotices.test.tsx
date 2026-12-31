import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { mockDialog } from '../../test/mockDialog'
import Settings from '../account/SettingsScreen'
import SignupConsentDialog from '../auth/SignupConsentDialog'
import { legalDocuments } from './legalDocuments'
import notices from './opensource.generated.json'

vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({busy:false,notice:'',signup:vi.fn()}),authErrorMessage:()=>''}))
vi.mock('../auth/EmailVerificationFields',()=>({default:()=>null}))
mockDialog()

it.each(['이용약관','개인정보처리방침','오픈소스 라이선스'])('opens %s from service terms and closes back to the trigger',title=>{
 render(<Settings type="service-terms" go={vi.fn()}/>)
 const trigger=screen.getByRole('button',{name:title}); trigger.focus();fireEvent.click(trigger)
 const dialog=screen.getByRole('dialog',{name:title})
 expect(dialog).toBeVisible()
 expect(within(dialog).queryByRole('button',{name:'확인하고 동의'})).not.toBeInTheDocument()
 expect(dialog).not.toHaveTextContent('검토용 초안')
 expect(within(dialog).getByRole('heading',{name:title})).toHaveFocus()
 fireEvent.click(within(dialog).getByRole('button',{name:'닫기'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(trigger).toHaveFocus()
})
it('keeps current signup consent unchanged when viewing and dismissing privacy',()=>{
 render(<SignupConsentDialog disabled={false} onClose={vi.fn()} onContinue={vi.fn()}/>)
 const consent=screen.getByRole('checkbox',{name:'개인정보처리방침 동의 (필수)'})
 fireEvent.click(screen.getByRole('link',{name:'개인정보처리방침 보기'}))
 const privacy=screen.getByRole('dialog',{name:'개인정보처리방침'})
 expect(privacy).toHaveTextContent(legalDocuments.privacy.sections[0].body)
 fireEvent(privacy,new Event('cancel',{cancelable:true}))
 expect(consent).not.toBeChecked()
 fireEvent.click(consent)
 fireEvent.click(screen.getByRole('link',{name:'개인정보처리방침 보기'}))
 fireEvent.click(within(screen.getByRole('dialog',{name:'개인정보처리방침'})).getByRole('button',{name:'닫기'}))
 expect(consent).toBeChecked()
})
it('includes actual installed runtime package versions and license texts',()=>{
 for(const name of ['react','react-dom','scheduler']) {
  const row=notices.find(item=>item.name===name)
  expect(row?.version).toMatch(/^\d+\./)
  expect(row?.text).toContain('MIT License')
  expect(row?.text).toMatch(/Copyright/i)
 }
 expect(legalDocuments.privacy.status).toBe('draft')
})

it('shows the component-specific policy alongside unmodified license texts',()=>{
 render(<Settings type="service-terms" go={vi.fn()}/>)
 fireEvent.click(screen.getByRole('button',{name:'오픈소스 라이선스'}))
 const dialog=screen.getByRole('dialog')
 expect(dialog).toHaveTextContent('MoneySheet 전체를 하나의 오픈소스 라이선스로 배포한다는 선언이 아닙니다.')
 expect(within(dialog).getByRole('link',{name:'MIT 라이선스 안내'})).toHaveAttribute('href','https://opensource.org/license/mit')
 for(const item of notices)expect(dialog.textContent).toContain(item.text)
})
