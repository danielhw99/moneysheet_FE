import type {EmailSignupDraft} from './EmailSignupScreen'
import type {SignupConsent} from './SignupConsentDialog'
import GoogleAuthEntry from './GoogleAuthEntry'
import { publicLegalPath } from '../legal/publicLegalLinks'
import LegalNoticeDialog from '../legal/LegalNoticeDialog'
import { SIGNUP_PRIVACY_VERSION, SIGNUP_TERMS_VERSION, type LegalDocumentKind } from '../legal/legalDocuments'
import { useRef, useState } from 'react'
import type { Screen } from '../../types/navigation'
import { useTheme } from '../../theme/theme'
import { ApiError } from '../../api/httpClient'
import { authErrorMessage, useAuth } from './AuthProvider'
import EmailVerificationFields from './EmailVerificationFields'

export default function AuthScreen({ go, signup = false, initialConsent, signupDetails }: { go: (s: Screen) => void; signup?: boolean; initialConsent?:SignupConsent; signupDetails?:EmailSignupDraft }) {
  const auth = useAuth(), theme = useTheme()
  const [googleSignup,setGoogleSignup]=useState(false)
  const [legal,setLegal] = useState<LegalDocumentKind|null>(null)
  const [email, setEmail] = useState(signupDetails?.email??'')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState(signupDetails?.password??'')
  const [confirmation, setConfirmation] = useState(signupDetails?.confirmation??'')
  const [rememberMe, setRememberMe] = useState(false)
  const [agreed, setAgreed] = useState(initialConsent?.privacyAgreed??false)
  const [termsAgreed, setTermsAgreed] = useState(initialConsent?.termsAgreed??false)
  const [ageConfirmed, setAgeConfirmed] = useState(initialConsent?.ageConfirmed??false)
  const [storedVerificationToken, setVerificationToken] = useState('')
  const verificationToken=signupDetails?(Date.parse(signupDetails.verificationExpiresAt)>Date.now()?signupDetails.verificationToken:''):storedVerificationToken
  const [verificationRevision, setVerificationRevision] = useState(0)
  const [touched, setTouched] = useState({ email: false, nickname: false, password: false, confirmation: false, termsAgreed: false, privacyAgreed: false, ageConfirmed: false })
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({})
  const [failure, setFailure] = useState('')
  const submitting = useRef(false)
  const length = Array.from(password).length
  const errors = {
    email: !email.trim() ? '이메일을 입력해 주세요.' : email.trim().length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.trim()) ? '올바른 이메일 형식을 입력해 주세요.' : '',
    nickname: signup && (!nickname.trim() || nickname.trim().length > 50) ? '닉네임을 1~50자로 입력해 주세요.' : '',
    password: !password.length ? '비밀번호를 입력해 주세요.' : (signup ? length < 10 || length > 20 : length > 128) ? (signup ? '비밀번호는 10~20자로 입력해 주세요.' : '비밀번호는 128자 이내로 입력해 주세요.') : '',
    confirmation: signup && (!confirmation || confirmation !== password) ? '비밀번호가 일치하지 않아요.' : '',
    termsAgreed: signup && !termsAgreed ? '이용약관을 확인하고 동의해 주세요.' : '',
    privacyAgreed: signup && !agreed ? '개인정보처리방침을 확인하고 동의해 주세요.' : '',
    ageConfirmed: signup && !ageConfirmed ? '만 14세 이상인지 확인해 주세요.' : '',
  }
  const canSubmit = Object.values(errors).every(error => !error) && !auth.busy && (!signup || !!verificationToken)
  const touch = (field: keyof typeof touched) => setTouched(previous => ({ ...previous, [field]: true }))
  const edit = (field: string) => { setFailure(''); setServerErrors(previous => ({ ...previous, [field]: '' })) }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setTouched({ email: true, nickname: true, password: true, confirmation: true, termsAgreed: true, privacyAgreed: true, ageConfirmed: true })
    if (!canSubmit || submitting.current) return
    submitting.current = true; setFailure(''); setServerErrors({})
    try {
      const input = { email: email.trim().toLowerCase(), password }
      if (signup) {
        await auth.signup({ ...input, nickname: nickname.trim(), privacyPolicyVersion: SIGNUP_PRIVACY_VERSION, privacyAgreed: agreed, termsAgreed, termsVersion: SIGNUP_TERMS_VERSION, ageConfirmed, verificationToken })
        go('login')
      } else await auth.login({ ...input, rememberMe })
    } catch (error) {
      setFailure(authErrorMessage(error))
      if (error instanceof ApiError) setServerErrors(Object.fromEntries(error.fieldErrors.map(item => [item.field, item.message])))
      if (error instanceof ApiError && error.fieldErrors.some(item => item.field === 'verificationToken')) {
        setVerificationToken(''); setVerificationRevision(previous => previous + 1); if(signupDetails)go('signup')
        setFailure('이메일 인증이 만료되었거나 사용됐어요. 인증을 다시 진행해 주세요.')
      }
    } finally { submitting.current = false }
  }
  const fieldError = (field: keyof typeof errors) => serverErrors[field] || (touched[field] ? errors[field] : '')
  return <main className="auth-screen">
    {signupDetails?<h1>프로필 편집</h1>:<h1 className="auth-brand"><img src={import.meta.env.BASE_URL+`brand/moneysheet-logo${theme==='dark'?'-dark':''}.svg`} alt="머니시트 Moneysheet" width="1200" height="360" /></h1>}
    <p className="auth-copy">{signup ? '나만의 월간 생활비 관리를 시작하세요.' : '오늘의 여유를 한눈에 확인하세요.'}</p>
    {auth.notice && <p role="status" className="form-help">{auth.notice}</p>}
    {!signupDetails&&<GoogleAuthEntry rememberMe={rememberMe} onSignupModeChange={setGoogleSignup}/>}
    {!googleSignup&&<><form className="form-stack" onSubmit={submit} noValidate aria-busy={auth.busy}>
      {!signupDetails&&<><label className="field"><span id="auth-email-label">이메일</span>
        <input aria-labelledby="auth-email-label" type="email" name="email" autoComplete="email" placeholder="name@example.com" maxLength={254} required disabled={auth.busy} value={email} onChange={event => {
          if (event.target.value.trim().toLowerCase() !== email.trim().toLowerCase()) setVerificationToken('')
          setEmail(event.target.value); edit('email')
        }} onBlur={() => touch('email')} aria-invalid={!!fieldError('email')} aria-describedby={fieldError('email') ? 'auth-email-error' : undefined} />
        {fieldError('email') && <small className="field-error" id="auth-email-error">{fieldError('email')}</small>}
      </label>
      {signup && <EmailVerificationFields key={verificationRevision} email={email} emailValid={!errors.email} disabled={auth.busy}
        request={auth.requestEmailVerification} confirm={auth.confirmEmailVerification} onVerified={setVerificationToken} />}</>}
      {signup && <label className="field"><span id="auth-nickname-label">닉네임</span>
        <input aria-labelledby="auth-nickname-label" name="nickname" autoComplete="nickname" placeholder="닉네임 입력" maxLength={50} required disabled={auth.busy} value={nickname} onChange={event => { setNickname(event.target.value); edit('nickname') }} onBlur={() => touch('nickname')} aria-invalid={!!fieldError('nickname')} aria-describedby={fieldError('nickname') ? 'auth-nickname-error' : undefined} />
        {fieldError('nickname') && <small className="field-error" id="auth-nickname-error">{fieldError('nickname')}</small>}
      </label>}
      {!signupDetails&&<><label className="field"><span id="auth-password-label">비밀번호</span>
        <input aria-labelledby="auth-password-label" type="password" name="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? '10~20자, 공백·한글 사용 가능' : '비밀번호 입력'} required disabled={auth.busy} value={password} onChange={event => { setPassword(event.target.value); edit('password') }} onBlur={() => touch('password')} aria-invalid={!!fieldError('password')} aria-describedby={fieldError('password') ? 'auth-password-error' : undefined} />
        {fieldError('password') && <small className="field-error" id="auth-password-error">{fieldError('password')}</small>}
      </label>
      {signup && <label className="field"><span id="auth-confirmation-label">비밀번호 확인</span>
        <input aria-labelledby="auth-confirmation-label" type="password" name="passwordConfirmation" autoComplete="new-password" placeholder="비밀번호를 다시 입력해 주세요" required disabled={auth.busy} value={confirmation} onChange={event => { setConfirmation(event.target.value); touch('confirmation') }} onBlur={() => touch('confirmation')} aria-invalid={!!fieldError('confirmation')} aria-describedby={fieldError('confirmation') ? 'auth-confirmation-error' : undefined} />
        {fieldError('confirmation') && <small className="field-error" id="auth-confirmation-error">{fieldError('confirmation')}</small>}
      </label>}
      </>}
      {signup && !initialConsent && <div className="signup-legal-consents">
        {([{kind:'terms',title:'이용약관',field:'termsAgreed',version:'termsVersion',checked:termsAgreed,setChecked:setTermsAgreed},{kind:'privacy',title:'개인정보처리방침',field:'privacyAgreed',version:'privacyPolicyVersion',checked:agreed,setChecked:setAgreed}] as const).map(item=>{
          const error=[fieldError(item.field),serverErrors[item.version]].filter(Boolean).join(' ')
          return <div key={item.kind}>
            <label className="policy">
              <input type="checkbox" required aria-label={`${item.title} 동의 (필수)`} aria-invalid={!!error} aria-describedby={error?`auth-${item.kind}-error`:undefined} disabled={auth.busy} checked={item.checked} onChange={event=>{
                touch(item.field);edit(item.field);edit(item.version)
                if(event.target.checked)setLegal(item.kind)
                else item.setChecked(false)
              }}/>
              <span><a href={publicLegalPath(item.kind,import.meta.env.BASE_URL)} onClick={event=>{event.preventDefault();if(!auth.busy)setLegal(item.kind)}} aria-disabled={auth.busy}>{item.title}</a> 동의 (필수)</span>
            </label>
            {error && <small className="field-error" id={`auth-${item.kind}-error`}>{error}</small>}
          </div>
        })}
        <div>
          <label className="policy"><input type="checkbox" required aria-label="만 14세 이상입니다 (필수)" checked={ageConfirmed} disabled={auth.busy} aria-invalid={!!fieldError('ageConfirmed')} aria-describedby={fieldError('ageConfirmed')?'auth-age-error':undefined} onChange={event=>{setAgeConfirmed(event.target.checked);touch('ageConfirmed');edit('ageConfirmed')}}/><span>만 14세 이상입니다 (필수)</span></label>
          {fieldError('ageConfirmed') && <small className="field-error" id="auth-age-error">{fieldError('ageConfirmed')}</small>}
        </div>
      </div>}
      {!signup && <div><label className="policy"><input type="checkbox" checked={rememberMe} disabled={auth.busy} onChange={event => setRememberMe(event.target.checked)} /> <span>로그인 유지</span></label>
        <p className="form-help">이 브라우저에서 최대 30일간 유지돼요. 공용 기기에서는 선택하지 마세요.</p></div>}
      {signupDetails&&!verificationToken&&<p className="field-error" role="status">이메일 인증이 만료됐어요. 뒤로 돌아가 인증을 다시 진행해 주세요.</p>}
      {failure && <p className="field-error" role="alert">{failure}</p>}
      <button className="primary-button" type="submit" disabled={!canSubmit}>{auth.busy ? '처리 중…' : signup ? '가입하기' : '로그인'}</button>
      <p className="form-help">{signup ? '이메일 인증을 완료한 뒤 가입해 주세요. 비밀번호 찾기는 아직 지원하지 않아요.' : '이메일과 비밀번호로 로그인해 주세요.'}</p>
    </form>
    <button className="text-button" type="button" disabled={auth.busy} onClick={() => go(signup ? 'login' : 'signup')}>{signup ? '이미 계정이 있어요 · 로그인' : '처음이신가요? 회원가입'}</button>
    </>}
    <p className="form-help auth-service-description">월 예산과 식비, 내역을 기록하고 돈의 흐름을 확인하는 가계부입니다.</p>
    <nav className="auth-legal-links" aria-label="공개 서비스 안내">
      <a href={publicLegalPath('terms',import.meta.env.BASE_URL)} target="_blank" rel="noopener noreferrer">공개 이용약관</a>
      <a href={publicLegalPath('privacy',import.meta.env.BASE_URL)} target="_blank" rel="noopener noreferrer">공개 개인정보처리방침</a>
      <a href={publicLegalPath('account-deletion',import.meta.env.BASE_URL)} target="_blank" rel="noopener noreferrer">계정 삭제 안내</a>
    </nav>
    <LegalNoticeDialog kind={legal} disabled={auth.busy} onClose={()=>setLegal(null)} onAgree={()=>{
      if(legal==='terms'){setTermsAgreed(true);touch('termsAgreed');edit('termsAgreed');edit('termsVersion')}
      if(legal==='privacy'){setAgreed(true);touch('privacyAgreed');edit('privacyAgreed');edit('privacyPolicyVersion')}
    }}/>
  </main>
}
