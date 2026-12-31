import {mockDialog} from '../../test/mockDialog'
import {render,screen} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import EmailLoginScreen from '../auth/EmailLoginScreen'
import SignupConsentDialog from '../auth/SignupConsentDialog'
import {legalDocuments,SIGNUP_PRIVACY_VERSION,SIGNUP_TERMS_VERSION} from './legalDocuments'
import {publicLegalPath} from './publicLegalLinks'
mockDialog()
vi.mock('../auth/AuthProvider',()=>({useAuth:()=>({busy:false,notice:''}),authErrorMessage:()=>''}))
it('identifies the real privacy officer separately from the developer and only publishes the supplied contact',()=>{
 const contact=legalDocuments.privacy.sections.find(row=>row.title.startsWith('제16조'))!
 expect(contact.body).toContain('개인정보 보호책임자: 이형욱')
 expect(contact.body).toContain('개발자명: danielhw99')
 expect(contact.body).toContain('moneysheet.site@gmail.com')
 expect(contact.body).not.toMatch(/공개 요건|출시 전|010-\d|담당부서:.*팀/)
})
it('keeps inquiry retention distinct from credentials, logs and backup limits',()=>{
 const retention=legalDocuments.privacy.sections.find(row=>row.title.startsWith('제6조'))!.body
 expect(retention).toContain('일반 문의 기록')
 expect(retention).toContain('문의 처리 완료일로부터 3개월')
 expect(retention).toContain('현재 모든 로그·백업에 이 기한이 적용됐다는 의미는 아닙니다')
})
it('does not silently replace the consent version or claim Google is already deployed',()=>{
 expect(SIGNUP_TERMS_VERSION).toBe(legalDocuments.terms.effectiveDate)
 expect(SIGNUP_PRIVACY_VERSION).toBe(legalDocuments.privacy.effectiveDate)
 expect(SIGNUP_PRIVACY_VERSION).toBe('2026-12-01')
 expect(legalDocuments.terms.sections.find(row=>row.title.startsWith('제5조'))!.body).toContain('제공하는 경우')
 expect(legalDocuments.privacy.sections.find(row=>row.title.startsWith('제3조'))!.body).toContain('Google 가입·로그인을 선택하는 경우')
})
it('makes public legal links available before login and preserves real signup link destinations',()=>{
 const view=render(<EmailLoginScreen onSignup={vi.fn()}/>)
 expect(screen.getByRole('link',{name:'개인정보처리방침'})).toHaveAttribute('href','/privacy/')
 expect(screen.getByRole('link',{name:'이용약관'})).toHaveAttribute('href','/terms/')
 view.rerender(<SignupConsentDialog disabled={false} onClose={vi.fn()} onContinue={vi.fn()}/>)
 expect(screen.getByRole('link',{name:'개인정보처리방침 보기'})).toHaveAttribute('href','/privacy/')
 expect(screen.getByRole('link',{name:'이용약관 보기'})).toHaveAttribute('href','/terms/')
})
it.each([['/','/privacy/'],['/preview/','/preview/privacy/'],['./','./privacy/'],['','./privacy/']])('keeps app legal links under their base %s',(base,expected)=>{expect(publicLegalPath('privacy',base)).toBe(expected)})

it('separates external redress from the service contact and lists current consultation routes',()=>{
 const redress=legalDocuments.privacy.sections.find(row=>row.title.startsWith('제17조'))!.body
 expect(redress).toContain('118')
 expect(redress).toContain('1833-6972')
 expect(redress).toContain('1301')
 expect(redress).toContain('182')
 expect(redress).toContain('https://ecrm.police.go.kr/')
 expect(redress).toContain('필수 조건은 아닙니다')
})
it('describes the planned Google profile scope without claiming the import is already live',()=>{
 const collection=legalDocuments.privacy.sections.find(row=>row.title.startsWith('제3조'))!.body
 expect(collection).toContain('이름과 프로필 이미지(URL 포함)')
 expect(collection).toContain('기능을 도입할 때')
 expect(collection).toContain('덮어쓰지 않습니다')
 expect(collection).not.toContain('생년월일·프로필 사진을 가져오지')
})
