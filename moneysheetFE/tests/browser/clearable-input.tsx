import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import ClearableInput from '../../src/components/ClearableInput'
import MoneyInput from '../../src/components/MoneyInput'
import Icon from '../../src/components/Icon'
import '../../src/index.css'
import '../../src/styles/visual-theme.css'
import '../../src/theme/theme.css'
import '../../src/theme/retro.css'
function Preview(){
 const [email,setEmail]=useState('example@email.com'),[password,setPassword]=useState('preview password'),[visible,setVisible]=useState(false),[amount,setAmount]=useState('123,456'),[locked,setLocked]=useState(false)
 return <div className="prototype"><main className="auth-screen" style={{padding:24}}><h1>입력 지우기 미리보기</h1><p>커밋3 공통 UI 검수용</p>
 <form className="form-stack" onSubmit={event=>event.preventDefault()}><fieldset disabled={locked} style={{border:0,padding:0,minWidth:0,display:'grid',gap:24}}>
 <label className="field"><span>이메일</span><ClearableInput aria-label="이메일" type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} onClear={()=>setEmail('')} clearLabel="이메일 지우기"/></label>
 <label className="field"><span>비밀번호</span><ClearableInput aria-label="비밀번호" type={visible?'text':'password'} autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)} onClear={()=>setPassword('')} clearLabel="비밀번호 지우기" trailingAction={<button type="button" aria-label="비밀번호 표시" onClick={()=>setVisible(value=>!value)}><Icon name={visible?'eye-off':'eye'}/></button>}/></label>
 <label className="field"><span>월 예산</span><div className="money-input"><MoneyInput clearable unit="원" aria-label="월 예산" value={amount} onValueChange={setAmount}/></div></label>
 </fieldset><button type="button" onClick={()=>setLocked(value=>!value)}>{locked?'입력 잠금 해제':'입력 잠금'}</button></form>
 </main></div>
}
createRoot(document.getElementById('root')!).render(<Preview/> )
