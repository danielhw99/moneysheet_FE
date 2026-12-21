import {useEffect,useRef,useState,type ReactNode} from 'react'
import Header from '../../components/Header'
import ClearableInput from '../../components/ClearableInput'
import {useAuth} from '../auth/AuthProvider'
import {googleApi} from '../auth/googleApi'
import './email-change.css'

export default function EmailChangeScreen({onBack,accountMenu}:{onBack:()=>void;accountMenu?:ReactNode}){
 const auth=useAuth()
 const title=useRef<HTMLHeadingElement>(null)
 const [email,setEmail]=useState('')
 const [passwordEnabled,setPasswordEnabled]=useState<boolean|null>(null)
 const [failure,setFailure]=useState(false)
 const [attempt,setAttempt]=useState(0)
 useEffect(()=>{title.current?.focus({preventScroll:true})},[])
 useEffect(()=>{
  let active=true
  setPasswordEnabled(null);setFailure(false)
  void(async()=>{
   const status=await googleApi.status()
   const methods=status.enabled?await googleApi.methods():{passwordEnabled:true,userId:auth.profile?.id}
   if(active){if(methods.userId!==undefined&&methods.userId!==auth.profile?.id)throw new Error('Account changed');setPasswordEnabled(methods.passwordEnabled)}
  })().catch(()=>{if(active)setFailure(true)})
  return()=>{active=false}
 },[auth.profile?.id,attempt])
 return <main className="detail-shell settings-screen email-change-screen">
  <Header title="이메일 주소 변경" onBack={onBack} right={accountMenu}/>
  <section className="email-change-content">
   <h1 ref={title} tabIndex={-1}>새 이메일 주소를<br/>입력해 주세요.</h1>
   <p className="form-help">변경 후 모든 기기에서 로그아웃됩니다.</p>
   <div className="email-change-current"><span>현재 이메일 주소</span><strong>{auth.profile?.email}</strong></div>
   <label className="field"><span>새 이메일 주소</span><ClearableInput type="email" autoComplete="off" inputMode="email" placeholder="이메일 주소" value={email} onChange={event=>setEmail(event.target.value)} onClear={()=>setEmail('')} clearLabel="새 이메일 주소 지우기"/></label>
   {passwordEnabled!==null&&<p className="form-help">{passwordEnabled?'현재 비밀번호로 본인 확인 후 인증번호를 보내드립니다.':'연결된 Google 계정으로 본인 확인 후 인증번호를 보내드립니다.'}</p>}
   {failure&&<div role="alert"><p>로그인 방법을 확인하지 못했어요.</p><button type="button" className="secondary-button" onClick={()=>setAttempt(value=>value+1)}>다시 시도</button></div>}
   <div className="email-change-actions"><button type="button" className="primary-button" disabled>인증번호 받기</button><p className="form-help">인증번호 발송 기능은 다음 단계에서 연결됩니다.</p></div>
  </section>
 </main>
}
