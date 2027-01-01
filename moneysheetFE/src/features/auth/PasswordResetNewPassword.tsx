import {useEffect,useRef,useState} from 'react'
import ClearableInput from '../../components/ClearableInput'
import Icon from '../../components/Icon'

export default function PasswordResetNewPassword({email,busy=false,retrySeconds=0,failure='',onSubmit}:{email:string;busy?:boolean;retrySeconds?:number;failure?:string;onSubmit?:(password:string)=>Promise<void>}){
 const title=useRef<HTMLHeadingElement>(null)
 const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState('')
 const [visible,setVisible]=useState({password:false,confirmation:false}),[touched,setTouched]=useState({password:false,confirmation:false})
 useEffect(()=>{title.current?.focus({preventScroll:true})},[])
 const length=Array.from(password).length
 const errors={password:length<10||length>20?'비밀번호는 10~20자로 입력해 주세요.':'',confirmation:!confirmation?'비밀번호를 다시 입력해 주세요.':confirmation!==password?'비밀번호가 일치하지 않아요.':''}
 const field=(kind:'password'|'confirmation',label:string,value:string,change:(value:string)=>void)=><div className="password-reset-password-field">
  <label className="field"><span>{label}</span><div className="signup-password-input">
   <ClearableInput name={kind==='password'?'newPassword':'newPasswordConfirmation'} type={visible[kind]?'text':'password'} autoComplete="off" disabled={busy} value={value} placeholder={kind==='password'?'10~20자, 공백·한글 사용 가능':'비밀번호를 다시 입력해 주세요'} aria-label={label} aria-invalid={touched[kind]&&!!errors[kind]} aria-describedby={[kind==='password'?'reset-password-help':'',touched[kind]&&errors[kind]?'reset-'+kind+'-error':''].filter(Boolean).join(' ')||undefined} onChange={event=>change(event.target.value)} onBlur={()=>setTouched(previous=>({...previous,[kind]:true}))} onClear={()=>{change('');setTouched(previous=>({...previous,[kind]:true}))}} clearLabel={label+' 지우기'} trailingAction={<button type="button" className="text-button password-reset-visibility" aria-label={label+' '+(visible[kind]?'숨기기':'표시')} aria-pressed={visible[kind]} disabled={busy} onClick={()=>setVisible(previous=>({...previous,[kind]:!previous[kind]}))}><Icon name={visible[kind]?'eye-off':'eye'}/></button>}/>
  </div></label>
  {touched[kind]&&errors[kind]&&<p className="field-error" id={'reset-'+kind+'-error'}>{errors[kind]}</p>}
 </div>
 return <main className="auth-screen password-reset-screen">
  <form autoComplete="off" className="password-reset-form" noValidate aria-busy={busy} onSubmit={event=>{event.preventDefault();setTouched({password:true,confirmation:true});if(!busy&&retrySeconds===0&&!errors.password&&!errors.confirmation)void onSubmit?.(password)}}>
   <div className="password-reset-content">
    <h1 ref={title} tabIndex={-1}>새 비밀번호를 설정해 주세요.</h1>
    <p className="form-help password-reset-description">{email}</p>
    {field('password','새 비밀번호',password,setPassword)}
    <p className="form-help" id="reset-password-help">10~20자, 공백·한글을 사용할 수 있어요.</p>
    {field('confirmation','비밀번호 확인',confirmation,setConfirmation)}
    {!!confirmation&&!errors.password&&!errors.confirmation&&<p role="status" className="form-help">비밀번호가 일치해요.</p>}
    {failure&&<p role="alert" className="field-error">{failure}</p>}
   </div>
   <button type="submit" className="primary-button" disabled={busy||retrySeconds>0||!!errors.password||!!errors.confirmation||!onSubmit}>{busy?'변경 중…':retrySeconds>0?retrySeconds+'초 후 다시 시도':'비밀번호 변경'}</button>
  </form>
 </main>
}
