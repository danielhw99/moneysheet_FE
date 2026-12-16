import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import GoogleAuthDialog,{type GoogleAuthDialogState} from './GoogleAuthDialog'
import GoogleButton from './GoogleButton'
import '../../index.css'
import '../../styles/visual-theme.css'
import '../../theme/theme.css'
import '../../theme/retro.css'
import {initializeTheme} from '../../theme/theme'
import {initializeFontSize} from '../../theme/fontSize'

function Preview(){
 const [state,setState]=useState<GoogleAuthDialogState|null>('waiting')
 return <><aside style={{padding:12,display:'flex',flexWrap:'wrap',gap:12,borderBottom:'1px solid var(--divider)'}} aria-label="개발 전용 화면 선택"><small>화면 검수 · Google 인증 연동 전</small>{(['waiting','blocked','error'] as const).map((value,index)=><button key={value} onClick={()=>setState(value)}>{['대기','차단','실패'][index]}</button>)}</aside><main className="auth-screen login-choice-screen"><h1>로그인</h1><button type="button" className="primary-button login-email-choice" onClick={()=>setState(null)}>메일주소로 로그인</button><GoogleButton onClick={()=>setState('waiting')}>Google로 로그인</GoogleButton><p className="signup-login-link">계정이 없으신가요? <button className="text-button" onClick={()=>setState(null)}>계정 등록</button></p></main>{state&&<GoogleAuthDialog state={state} onCancel={()=>setState(null)} onContinue={()=>setState('waiting')} onRetry={()=>setState('waiting')}/>}</>
}
if(import.meta.env.DEV){initializeTheme();initializeFontSize();createRoot(document.getElementById('root')!).render(<Preview/>)}

