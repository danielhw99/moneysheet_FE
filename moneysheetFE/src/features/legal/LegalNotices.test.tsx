import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { mockDialog } from '../../test/mockDialog'
import Settings from '../account/SettingsScreen'
import AuthScreen from '../auth/AuthScreen'
import { legalDocuments } from './legalDocuments'
import notices from './opensource.generated.json'

vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({busy:false,notice:'',signup:vi.fn()}),authErrorMessage:()=>''}))
vi.mock('../auth/EmailVerificationFields',()=>({default:()=>null}))
mockDialog()

it.each(['이용약관','개인정보처리방침','오픈소스 라이선스'])('opens %s from settings and closes back to the trigger',title=>{
 render(<Settings type="settings" go={vi.fn()}/>)
 const trigger=screen.getByRole('button',{name:title}); trigger.focus();fireEvent.click(trigger)
 const dialog=screen.getByRole('dialog',{name:title})
 expect(dialog).toBeVisible()
 expect(within(dialog).getByRole('heading',{name:title})).toHaveFocus()
 fireEvent.click(within(dialog).getByRole('button',{name:'닫기'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(trigger).toHaveFocus()
})
it('keeps signup inputs and consent unchanged when viewing and dismissing privacy',()=>{
 render(<AuthScreen signup go={vi.fn()}/>)
 fireEvent.change(screen.getByLabelText('이메일'),{target:{value:'person@example.com'}})
 fireEvent.change(screen.getByLabelText('닉네임'),{target:{value:'test'}})
 fireEvent.change(screen.getByLabelText('비밀번호'),{target:{value:'password1234'}})
 const consent=screen.getByRole('checkbox')
 fireEvent.click(screen.getByRole('button',{name:'개인정보처리방침 보기'}))
 expect(screen.getByRole('dialog',{name:'개인정보처리방침'})).toHaveTextContent(legalDocuments.privacy.sections[0].body)
 fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'})
 fireEvent(screen.getByRole('dialog'),new Event('cancel',{cancelable:true}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(screen.getByLabelText('이메일')).toHaveValue('person@example.com')
 expect(screen.getByLabelText('닉네임')).toHaveValue('test')
 expect(screen.getByLabelText('비밀번호')).toHaveValue('password1234')
 expect(consent).not.toBeChecked()
 fireEvent.click(consent)
 fireEvent.click(screen.getByRole('button',{name:'개인정보처리방침 보기'}))
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'닫기'}))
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
