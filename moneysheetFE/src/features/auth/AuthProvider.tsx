import {emailChangeApi,EmailChangeNotSentError,type EmailChangeApi,type EmailChangeInput} from '../account/emailChangeApi'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {forgetAccount,saveAccount,accountListRevision} from './googleAccounts'
import {googleApi} from './googleApi'
import {disableGoogleIdentityAutoSelect} from './googleIdentity'
import { ApiError } from '../../api/httpClient'
import type { UserProfile } from '../../data/models'
import { SignupNotSentError, createAuthApi, type AuthApi, type LoginInput, type SignupInput, type VerificationSent, type VerificationConfirmed, type VerificationConfirmation } from './authApi'

export function authErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return '처리하지 못했어요. 잠시 후 다시 시도해 주세요.'
  if (error.code === 'DEMO_ACCOUNT_PROTECTED') return '시연 계정은 비밀번호·이메일 변경과 회원 탈퇴가 제한돼요.'
  if (error.code === 'SIGNUP_LOGIN_REQUIRED') return '가입 결과를 확인하지 못했어요. 재가입하지 말고 이메일로 로그인해 주세요.'
  if (error.code === 'INVALID_CREDENTIALS') return '이메일 또는 비밀번호를 확인해 주세요.'
  if (error.code === 'EMAIL_ALREADY_EXISTS') return '이미 가입한 이메일이에요. 로그인해 주세요.'
  if (error.code === 'CSRF_INVALID') return '요청 인증 정보를 확인하지 못했어요. 입력 내용을 유지한 채 다시 눌러 주세요.'
  if (error.code === 'RATE_LIMITED') return error.retryAfterSeconds ? `요청이 많아요. ${error.retryAfterSeconds}초 후 다시 시도해 주세요.` : '요청이 많아요. 잠시 후 다시 시도해 주세요.'
  if (error.code === 'VALIDATION') return '입력값과 비밀번호 조건을 확인해 주세요.'
  if (error.code === 'UNAUTHENTICATED') return '로그인이 만료됐어요. 다시 로그인해 주세요.'
  if (error.code === 'NETWORK') return '서버와 연결하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.'
  if (error.code === 'SESSION_CHANGED') return '인증 상태가 변경됐어요. 다시 시도해 주세요.'
  return '서버 응답을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'
}
type AuthState = {
  profile: UserProfile | null; sessionKey: string; validationRevision: number; initializing: boolean; bootstrapError: string;
  notice: string; busy: boolean; retry: () => void; retryGoogle?: () => void;
  updateProfile: (input: { nickname: string }) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>; deleteAvatar: () => Promise<void>;
  changePassword: (input: { currentPassword: string; newPassword: string }) => Promise<void>;
  deleteAccount: (input: { currentPassword: string } | { expectedUserId: string }) => Promise<void>;
  completeAccountDeletion: () => void;
  changeEmail:(input:EmailChangeInput,expectedUserId:string)=>Promise<void>;
  logoutAll: (expectedUserId?:string) => Promise<void>;
  login: (input: LoginInput) => Promise<void>; signup: (input: SignupInput, avatar?:File) => Promise<void>; logout: (message?:string) => Promise<void>;
  requestEmailVerification: (email: string) => Promise<VerificationSent>;
  confirmEmailVerification: (input: VerificationConfirmation) => Promise<VerificationConfirmed>;
}
const Context = createContext<AuthState | null>(null)
const unauthorized = (error: unknown) => error instanceof ApiError && error.status === 401

export function AuthProvider({ children, api: implementation,emailApi=emailChangeApi }: { children: ReactNode; api?: AuthApi;emailApi?:EmailChangeApi }) {
  const [api] = useState(() => implementation ?? createAuthApi())
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [validationRevision, setValidationRevision] = useState(0)
  const [sessionNumber, setSessionNumber] = useState(0)
  const [initializing, setInitializing] = useState(true)
  const [bootstrapError, setBootstrapError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const current = useRef<UserProfile | null>(null)
  const epoch = useRef(0)
  const checkSequence = useRef(0)
  const checking = useRef<{ epoch: number; sequence: number; entry:boolean } | null>(null)
  const pendingEntry=useRef(false)
  const working = useRef(false)
  const preservingSession=useRef(false)

  const clear = useCallback((message = '') => {
    pendingEntry.current=false;current.current = null; setProfile(null); setNotice(message); setSessionNumber(value => value + 1)
  }, [])
  const completeAccountDeletion = useCallback(() => {
    epoch.current++
    const cleaned=!current.current||forgetAccount(current.current.id)
    if (current.current) try { localStorage.removeItem(`moneysheet:onboarding:v1:${current.current.id}`) } catch { /* In-memory session still ends. */ }
    api.resetCsrf(); clear(cleaned?'회원 탈퇴가 완료됐어요.':'회원 탈퇴가 완료됐어요. 이 브라우저의 저장 계정 정리를 마치지 못했어요. 계정 목록을 다시 열면 정리를 재시도합니다.')
  }, [api, clear])
  const accept = useCallback((value: UserProfile, newSession = false) => {
    if (newSession || current.current?.id !== value.id) {
      api.resetCsrf(); setSessionNumber(previous => previous + 1)
    }
    current.current = value; setProfile(value)
  }, [api])

  const check = useCallback(async (bootstrap = false, entry = false, saveGoogle = true):Promise<void> => {
    if (working.current) return
    const ticket = epoch.current
    const listRevision=accountListRevision()
    if (checking.current?.epoch === ticket) {if(entry&&!checking.current.entry)pendingEntry.current=true;return}
    if(entry)pendingEntry.current=false
    const sequence = ++checkSequence.current
    checking.current = { epoch: ticket, sequence, entry }
    if (bootstrap) { setInitializing(true); setBootstrapError('') }
    try {
      let value: UserProfile
      try { value = await api.me({entry}) } catch (error) {
        if (!unauthorized(error) || ticket !== epoch.current || sequence !== checkSequence.current) throw error
        try { value = await api.restoreSession(entry) } catch (restoreError) {
          if (!(restoreError instanceof ApiError) || restoreError.status !== 409
            || ticket !== epoch.current || sequence !== checkSequence.current) throw restoreError
          // Another tab may already have installed a new session cookie; never loop rotations.
          value = await api.me()
        }
      }
      if (ticket === epoch.current && sequence === checkSequence.current) { accept(value)
        if (saveGoogle) {
          void googleApi.methods().then(methods => {
            if (ticket === epoch.current && sequence === checkSequence.current && current.current?.id === value.id && methods.userId === value.id && methods.googleLinked && methods.googleEmail)
              saveAccount({id:value.id,nickname:value.nickname,email:methods.googleEmail},listRevision)
          }).catch(() => { /* Saving a shortcut is optional. */ })
        }
        setNotice(''); setValidationRevision(previous => previous + 1) }
    } catch (error) {
      if (ticket !== epoch.current || sequence !== checkSequence.current) return
      if (unauthorized(error)) {
        epoch.current++
        api.resetCsrf()
        clear(current.current ? '로그인이 만료됐어요. 다시 로그인해 주세요.' : '')
        if (bootstrap) setInitializing(false)
      }
      else if (bootstrap) setBootstrapError(authErrorMessage(error))
      else setNotice(authErrorMessage(error))
     } finally {
      const latest=checking.current?.sequence===sequence
      if(latest)checking.current=null
      if(bootstrap&&ticket===epoch.current&&sequence===checkSequence.current)setInitializing(false)
      if(latest&&!working.current&&pendingEntry.current&&ticket===epoch.current&&current.current&&document.visibilityState==='visible'){
        pendingEntry.current=false;void check(false,true)
      }
    }
  }, [api, accept, clear])

  useEffect(() => {
    const stop = api.onUnauthorized(() => {
      if (!current.current) return
      epoch.current++; clear('로그인이 만료됐어요. 다시 로그인해 주세요.')
    })
    void check(true,document.visibilityState==='visible')
    let wasVisible=document.visibilityState==='visible'
    const focus = () => { if (current.current) void check() }
    const visible = () => {
      const nowVisible=document.visibilityState==='visible',entered=nowVisible&&!wasVisible
      wasVisible=nowVisible
      if(!entered)return
      if(working.current){if(preservingSession.current&&current.current)pendingEntry.current=true;return}
      if(current.current)void check(false,true)
      else if(checking.current&&!checking.current.entry)pendingEntry.current=true
    }
    window.addEventListener('focus', focus)
    window.addEventListener('online', focus)
    document.addEventListener('visibilitychange', visible)
    return () => {
      epoch.current++; stop()
      window.removeEventListener('focus', focus)
      window.removeEventListener('online', focus)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [api, check, clear])

  const run = async <T,>(operation: () => Promise<T>, success: (value: T) => void, preserveSession=false) => {
    if (working.current) throw new ApiError(0, 'BUSY', '다른 인증 요청을 처리하고 있어요.')
    const owner=current.current?.id,preserve=preserveSession&&!!owner
    if(preserve)checkSequence.current++ // A pre-save profile response must not overwrite the saved value.
    else pendingEntry.current=false
    preservingSession.current=preserve;working.current=true;setBusy(true);setNotice('')
    const ticket=preserve?epoch.current:++epoch.current
    try {
      const value = await operation()
      if (ticket === epoch.current) success(value)
    } finally {
      working.current=false;preservingSession.current=false;setBusy(false)
      if(!preserve)pendingEntry.current=false
      else if(ticket===epoch.current&&current.current?.id===owner&&pendingEntry.current&&document.visibilityState==='visible')void check(false,true)
    }
  }

  return <Context.Provider value={{ profile, sessionKey: `${profile?.id ?? 'anonymous'}:${sessionNumber}`,
    validationRevision, initializing, bootstrapError, notice, busy, retry: () => { void check(true,true) }, retryGoogle: () => { void check(true,true,true) },
    login: input => run(() => api.login(input), value => accept(value, true)),
    signup: (input,avatar) => {
      let photoNotice=''
      return run(async()=>{
        let created:UserProfile
        try {created=await api.signup(input)}
        catch(error){
          if(error instanceof SignupNotSentError)throw error.originalError
          if(error instanceof ApiError && [400,403,409,429].includes(error.status))throw error
          // A signup commit may succeed even if session creation or its response fails.
          // Never repeat a non-idempotent signup to recover an uncertain result.
          api.resetCsrf()
          try {
            created=await api.me()
            if(created.email.trim().toLowerCase()!==input.email.trim().toLowerCase())throw new Error('Session mismatch')
          } catch {throw new ApiError(0,'SIGNUP_LOGIN_REQUIRED','Use email login to recover signup')}
        }
        if(avatar)try {created=await api.uploadAvatar(avatar)}
        catch(error){
          if(error instanceof ApiError && error.status===401)throw new ApiError(0,'SIGNUP_LOGIN_REQUIRED','Use email login to recover signup')
          photoNotice='회원가입을 완료했어요. 사진은 저장하지 못했으니 MY → 프로필 설정에서 다시 선택해 주세요.'
        }
        return created
      },value=>{accept(value,true);setNotice(photoNotice)})
    },
    requestEmailVerification: async email => {
      let result!: VerificationSent
      await run(() => api.requestEmailVerification(email), value => { result = value })
      if (!result) throw new ApiError(0, 'SESSION_CHANGED', '인증 상태가 변경됐어요.')
      return result
    },
    confirmEmailVerification: async input => {
      let result!: VerificationConfirmed
      await run(() => api.confirmEmailVerification(input), value => { result = value })
      if (!result) throw new ApiError(0, 'SESSION_CHANGED', '인증 상태가 변경됐어요.')
      return result
    },
    updateProfile: input => run(() => api.updateProfile(input), value => accept(value),true),
    uploadAvatar: file => run(() => api.uploadAvatar(file), value => accept(value),true),
    deleteAvatar: () => run(() => api.deleteAvatar(), value => accept(value),true),
    changePassword: input => run(() => api.changePassword(input), () => { api.resetCsrf(); clear('비밀번호가 변경됐어요. 다시 로그인해 주세요.') }),
    deleteAccount: input => {
      const owner='expectedUserId' in input?input.expectedUserId:current.current?.id
      let message=''
      return run(async()=>{
        await api.deleteAccount(input)
        const cleaned=!owner||forgetAccount(owner)
        if(owner)try{localStorage.removeItem(`moneysheet:onboarding:v1:${owner}`)}catch{/* Account deletion has already committed. */}
        message=cleaned?'회원 탈퇴가 완료됐어요.':'회원 탈퇴가 완료됐어요. 이 브라우저의 저장 계정 정리를 마치지 못했어요. 계정 목록을 다시 열면 정리를 재시도합니다.'
        // A concurrent 401 can clear this session before its deletion response arrives.
        if(!current.current){api.resetCsrf();setNotice(message)}
      },()=>{if(!current.current||current.current.id===owner){api.resetCsrf();clear(message)}})
    },
    changeEmail:(input,expectedUserId)=>{
      if(!current.current||current.current.id!==expectedUserId)throw new ApiError(409,'SESSION_CHANGED','계정이 변경됐어요. 다시 확인해 주세요.')
      return run(async()=>{
        const ticket=epoch.current
        const finish=(message:string)=>{
          // A concurrent 401 may have cleared the old session. Preserve a newer login.
          if(!current.current||epoch.current===ticket){epoch.current++;api.resetCsrf();disableGoogleIdentityAutoSelect();clear(message)}
        }
        try{
          await emailApi.change(input)
          finish('이메일 주소가 변경됐어요. 모든 기기에서 로그아웃되었습니다. 다시 로그인해 주세요.')
        }catch(error){
          if(error instanceof EmailChangeNotSentError)throw error
          if(error instanceof ApiError&&[400,403,409,429].includes(error.status))throw error
          finish(error instanceof ApiError&&error.status===401?'로그인이 만료됐어요. 다시 로그인해 주세요.':'이메일 변경 결과를 확인하지 못했어요. 다시 로그인하여 이메일 주소를 확인해 주세요.')
          throw error
        }
      },()=>{})
    },
    completeAccountDeletion,
    logoutAll: expectedUserId => run(() => api.logoutAll(expectedUserId??current.current?.id), () => {api.resetCsrf();disableGoogleIdentityAutoSelect();clear()}),
    logout: message => run(() => api.logout(), () => {disableGoogleIdentityAutoSelect();clear(message)}),
  }}>{children}</Context.Provider>
}
export function useAuth() {
  const value = useContext(Context)
  if (!value) throw new Error('AuthProvider가 필요합니다.')
  return value
}
