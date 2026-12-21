import {useEffect,useRef} from 'react'
import ClearableInput from '../../components/ClearableInput'
import './password-reset.css'

export default function PasswordResetScreen({email,onEmailChange}:{email:string;onEmailChange:(value:string)=>void}){
 const title=useRef<HTMLHeadingElement>(null)
 useEffect(()=>{title.current?.focus({preventScroll:true})},[])
 return <main className="auth-screen password-reset-screen">
  <form className="password-reset-form" onSubmit={event=>event.preventDefault()}>
   <div className="password-reset-content">
    <h1 ref={title} tabIndex={-1}>비밀번호 찾기</h1>
    <p className="form-help password-reset-description">가입할 때 사용한 이메일을 입력해 주세요.</p>
    <label className="field"><span>이메일 주소</span><ClearableInput name="email" type="email" inputMode="email" autoComplete="email" placeholder="이메일 주소" value={email} onChange={event=>onEmailChange(event.target.value)} onClear={()=>onEmailChange('')} clearLabel="이메일 주소 지우기"/></label>
    <p className="form-help password-reset-google">Google로 가입했다면 Google로 로그인해 주세요.</p>
   </div>
   <button type="submit" className="primary-button" disabled>인증번호 받기</button>
  </form>
 </main>
}
