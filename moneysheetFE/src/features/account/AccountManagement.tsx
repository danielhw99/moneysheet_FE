import {useAccountPolicy,type AccountPolicyState} from './useAccountPolicy'
import AccountPolicyNotice from './AccountPolicyNotice'
import ClearableInput from '../../components/ClearableInput'
import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import GoogleAccountPanel from './GoogleAccountPanel'
import { ApiError } from '../../api/httpClient'
import { authErrorMessage, useAuth } from '../auth/AuthProvider'

const length = (value: string) => Array.from(value).length
const accountError = (error: unknown) => error instanceof ApiError && error.code === 'INVALID_CREDENTIALS'
  ? '현재 비밀번호를 확인해 주세요.' : authErrorMessage(error)

export default function AccountManagement({deletionOnly=false,onClose=()=>{},onEmailChange=()=>{}}:{deletionOnly?:boolean;onClose?:()=>void;onEmailChange?:()=>void}={}) {
  const auth = useAuth()
  const policy=useAccountPolicy()
  const [passwordEnabled,setPasswordEnabled]=useState<boolean|null>(null)
  const [dialog, setDialog] = useState<'password' | 'deletion' | null>(deletionOnly?'deletion':null)
  const receivePasswordEnabled=useCallback((value:boolean|null)=>{setPasswordEnabled(value);if(deletionOnly)setDialog(value===true?'deletion':null);else if(value!==true)setDialog(null)},[deletionOnly])
  useEffect(()=>{if(policy.protectedAccount)setDialog(null)},[policy.protectedAccount])
  if(deletionOnly)return <div className="account-deletion-flow">
    <AccountPolicyNotice policy={policy}/>
    {policy.allowed&&!policy.loading&&<GoogleAccountPanel onPasswordEnabled={receivePasswordEnabled} deletionOnly onClose={onClose}/>}
    {passwordEnabled&&!policy.protectedAccount&&dialog==='deletion'&&<AccountDialog mode="deletion" close={onClose} policy={policy}/>}
  </div>
  return <div className="settings-form account-settings-list">
    <AccountPolicyNotice policy={policy}/>
    <button type="button" className="account-method-row account-email-summary" disabled={auth.busy||policy.loading||!policy.allowed} onClick={onEmailChange}><span>이메일 주소 변경</span><span className="account-method-value">{auth.profile?.email ?? ''}</span><Icon name="chevron"/></button>
    {passwordEnabled&&<button type="button" className="account-method-row" disabled={auth.busy||policy.loading||!policy.allowed} onClick={()=>setDialog('password')}><span>비밀번호 변경</span><Icon name="chevron"/></button>}
    <GoogleAccountPanel onPasswordEnabled={receivePasswordEnabled}/>
    {passwordEnabled&&!policy.protectedAccount&&(dialog==='password'||dialog==='deletion') && <AccountDialog mode={dialog} close={() => setDialog(null)} policy={policy} />}
  </div>
}

function AccountDialog({ mode, close, policy }: { mode: 'password' | 'deletion'; close: () => void; policy:AccountPolicyState }) {
  const auth = useAuth()
  const element = useRef<HTMLDialogElement>(null)
  const saving = useRef(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [failure, setFailure] = useState('')
  useEffect(() => {
    const dialog = element.current
    const opener=document.activeElement instanceof HTMLElement?document.activeElement:null
    dialog?.showModal()
    return () => { if (dialog?.open) dialog.close();if(opener?.isConnected&&!opener.matches(':disabled'))opener.focus({preventScroll:true}) }
  }, [])
  const isPassword = mode === 'password'
  const valid = length(currentPassword) >= 1 && length(currentPassword) <= 128 && (isPassword
    ? length(newPassword) >= 10 && length(newPassword) <= 20 && newPassword === confirmation : true)
  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!valid || auth.busy || policy.loading || !policy.allowed || saving.current) return
    saving.current = true; setFailure('')
    try { if (isPassword) await auth.changePassword({ currentPassword, newPassword }); else await auth.deleteAccount({ currentPassword }) }
    catch (error) { policy.handleError(error);setFailure(accountError(error)) }
    finally { saving.current = false }
  }
  return <dialog ref={element} className="guide-dialog account-dialog" aria-labelledby="account-dialog-title" aria-describedby="account-dialog-description" onCancel={event => { event.preventDefault(); if (!auth.busy) close() }}>
    <h2 id="account-dialog-title">{isPassword ? '비밀번호 변경' : '회원 탈퇴'}</h2>
    <p id="account-dialog-description">{isPassword ? '변경하면 모든 기기에서 로그아웃됩니다. 새 비밀번호로 다시 로그인해 주세요.' : '정말로 탈퇴하시겠습니까?'}</p>
    {policy.error&&<AccountPolicyNotice policy={policy}/>}
    <form onSubmit={submit} noValidate aria-busy={auth.busy}>
      <label className="field"><span>현재 비밀번호</span><ClearableInput autoFocus type="password" autoComplete="current-password" value={currentPassword} disabled={auth.busy} onChange={event => { setCurrentPassword(event.target.value); setFailure('') }}  onClear={()=>{ setCurrentPassword(''); setFailure('') }}/></label>
      {isPassword ? <>
        <label className="field"><span>새 비밀번호</span><ClearableInput type="password" autoComplete="new-password" value={newPassword} disabled={auth.busy} onChange={event => { setNewPassword(event.target.value); setFailure('') }}  onClear={()=>{ setNewPassword(''); setFailure('') }}/></label>
        <p className="form-help">10~20자로 입력해 주세요. 공백도 비밀번호에 포함됩니다.</p>
        <label className="field"><span>새 비밀번호 확인</span><ClearableInput type="password" autoComplete="new-password" value={confirmation} disabled={auth.busy} onChange={event => { setConfirmation(event.target.value); setFailure('') }}  onClear={()=>{ setConfirmation(''); setFailure('') }}/></label>
        {confirmation && newPassword !== confirmation && <p className="field-error">새 비밀번호가 일치하지 않아요.</p>}
      </> : null}
      {failure && <p role="alert" className="field-error">{failure}</p>}
      <div className="google-deletion-actions"><button type="submit" className={`primary-button ${isPassword ? '' : 'feedback-dialog-danger'}`} disabled={!valid || auth.busy || policy.loading || !policy.allowed}>{isPassword ? '비밀번호 변경하기' : '회원 탈퇴'}</button>
      <button type="button" className="secondary-button" disabled={auth.busy} onClick={close}>취소</button></div>
    </form>
  </dialog>
}
