import {useCallback,useEffect,useRef,useState} from 'react'
import {ApiError} from '../../api/httpClient'
import type {DemoAccount,DemoAdminApi} from '../../data/demoAdminApi'
import {adminError} from './form'

export default function DemoAccountSettings({api,onDenied,onBusy}:{api:DemoAdminApi;onDenied:(error:unknown)=>void;onBusy:(busy:boolean)=>void}){
 const [account,setAccount]=useState<DemoAccount|null>(null),[busy,setBusy]=useState(false),[failure,setFailure]=useState(''),[notice,setNotice]=useState('')
 const active=useRef(false),working=useRef(false),sequence=useRef(0),callbacks=useRef({onDenied,onBusy})
 callbacks.current={onDenied,onBusy}
 const load=useCallback(async()=>{
  if(working.current)return
  working.current=true;const ticket=++sequence.current
  setBusy(true);setFailure('');setNotice('');setAccount(null);callbacks.current.onBusy(true)
  try{
   const value=await api.read()
   if(active.current&&ticket===sequence.current)setAccount(value)
  }catch(error){
   if(active.current&&ticket===sequence.current){
    setFailure(error instanceof ApiError&&error.status===404?'등록된 시연 계정이 없습니다. 대상 계정 지정을 확인해 주세요.':adminError(error))
    callbacks.current.onDenied(error)
   }
  }finally{
   if(ticket===sequence.current)working.current=false
   if(active.current&&ticket===sequence.current){setBusy(false);callbacks.current.onBusy(false)}
  }
 },[api])
 useEffect(()=>{
  active.current=true;void load()
  return()=>{active.current=false;sequence.current++;working.current=false;callbacks.current.onBusy(false)}
 },[load])
 const save=async()=>{
  if(!account||working.current)return
  working.current=true;const ticket=++sequence.current
  setBusy(true);setFailure('');setNotice('');callbacks.current.onBusy(true)
  try{
   const value=await api.update({expectedUserId:account.userId,revision:account.revision,changesAllowed:!account.changesAllowed})
   if(active.current&&ticket===sequence.current){setAccount(value);setNotice('설정을 저장했어요.')}
  }catch(error){
   if(active.current&&ticket===sequence.current){
    setAccount(null)
    setFailure(error instanceof ApiError&&error.status===409?'설정이 변경됐어요. 최신 내용을 다시 확인해 주세요.':'저장 결과를 확인하지 못했어요. 다시 조회한 뒤 변경해 주세요.')
    callbacks.current.onDenied(error)
   }
  }finally{
   if(ticket===sequence.current)working.current=false
   if(active.current&&ticket===sequence.current){setBusy(false);callbacks.current.onBusy(false)}
  }
 }
 return <div className="admin-demo-settings" aria-busy={busy}>
  {busy&&<p role="status">{account?'설정을 저장하고 있어요.':'시연 계정을 확인하고 있어요.'}</p>}
  {failure&&<div><p role="alert">{failure}</p><button disabled={busy} onClick={()=>void load()}>다시 조회</button></div>}
  {account&&<><dl><dt>시연 계정</dt><dd>{account.email}</dd></dl>
   <label className="admin-demo-switch"><span><strong>계정 변경 허용</strong><span>{account.changesAllowed?'ON · 계정 변경을 허용합니다.':'OFF · 계정 변경을 차단합니다.'}</span></span><input type="checkbox" role="switch" aria-label="계정 변경 허용" checked={account.changesAllowed} disabled={busy} onChange={()=>void save()}/></label>
   <p>비밀번호 변경·재설정, 이메일 변경, 회원 탈퇴에 적용됩니다. 로그인과 가계부 사용은 유지됩니다.</p></>}
  {notice&&<p role="status">{notice}</p>}
 </div>
}
