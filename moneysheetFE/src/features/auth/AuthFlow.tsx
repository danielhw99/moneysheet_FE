import {useState} from 'react'
import Icon from '../../components/Icon'
import {useTheme} from '../../theme/theme'
import {useAuth} from './AuthProvider'
import AuthScreen from './AuthScreen'

type EntryScreen='start'|'login'|'signup'
export default function AuthFlow(){
 const auth=useAuth(),theme=useTheme()
 const [screen,setScreen]=useState<EntryScreen>(()=>{
  const callback=new URLSearchParams(window.location.search).get('google')
  return callback==='login'||callback==='account'||auth.notice?'login':'start'
 })
 const go=(next:EntryScreen)=>{if(!auth.busy)setScreen(next)}
 if(screen==='start')return <main className="auth-screen auth-start" aria-label="머니시트 시작">
  <div className="auth-start-brand"><h1 className="auth-brand"><img src={import.meta.env.BASE_URL+`brand/moneysheet-logo${theme==='dark'?'-dark':''}.svg`} alt="머니시트 Moneysheet" width="1200" height="360"/></h1></div>
  <div className="auth-start-actions">
   <button type="button" className="secondary-button" disabled={auth.busy} onClick={()=>go('signup')}>회원가입</button>
   <button type="button" className="primary-button" disabled={auth.busy} onClick={()=>go('login')}>로그인</button>
  </div>
 </main>
 return <div className="auth-entry" data-auth-view={screen}>
  <button type="button" className="icon-button auth-entry-back" aria-label="뒤로가기" disabled={auth.busy} onClick={()=>go('start')}><Icon name="back"/></button>
  <AuthScreen key={screen} signup={screen==='signup'} go={next=>{if(next==='login'||next==='signup')go(next)}}/>
 </div>
}
