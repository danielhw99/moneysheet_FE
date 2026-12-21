import AppVersionInfo from '../../version/AppVersionInfo'
import FontSizeSettings from '../../theme/FontSizeSettings'
import { useEffect, useState, type ReactNode } from 'react'
import { setTheme, useTheme } from '../../theme/theme'
import LegalNoticeDialog from '../legal/LegalNoticeDialog'
import type { LegalDocumentKind } from '../legal/legalDocuments'
import AccountManagement from './AccountManagement'
import {isEmailChangeReturn,clearEmailChangeReturn} from './emailChangeReturn'
import EmailChangeScreen from './EmailChangeScreen'
import {googleApi} from '../auth/googleApi'
import type { Screen } from '../../types/navigation'
import Icon from '../../components/Icon'
import Header from '../../components/Header'

export default function SimpleSettings({ type, go, busy = false, accountMenu }: { accountMenu?:ReactNode; busy?: boolean; type: 'account' | 'settings' | 'display-settings' | 'service-terms' | 'app-version'; go: (s: Screen) => void }) {
  const theme = useTheme()
  const [emailChange,setEmailChange]=useState(false)
  useEffect(()=>{
    if(type!=='account'||!isEmailChangeReturn())return
    let active=true
    void googleApi.status().then(result=>{
      if(active&&result.enabled&&result.status==='email_change_verified'&&isEmailChangeReturn())setEmailChange(true)
    }).catch(()=>{/* The account panel retains its existing status retry path. */})
    return()=>{active=false}
  },[type])
  const [legal,setLegal] = useState<LegalDocumentKind|null>(null)
  if(type==='account'&&emailChange)return <EmailChangeScreen onBack={()=>{clearEmailChangeReturn();setEmailChange(false)}} accountMenu={accountMenu}/>
  if (type === 'display-settings') return (
    <main className="detail-shell settings-screen">
      <Header title="화면 설정" onBack={() => go('settings')} right={accountMenu}/>
      <div className="settings-menu display-settings-sections">
        <fieldset className="theme-settings">
          <legend>화면 모드</legend>
          <div className="theme-options">
            <label className="theme-option"><input type="radio" name="theme" value="light" checked={theme === 'light'} onChange={() => setTheme('light')} />라이트 모드</label>
            <label className="theme-option"><input type="radio" name="theme" value="dark" checked={theme === 'dark'} onChange={() => setTheme('dark')} />다크 모드</label>
            <label className="theme-option"><input type="radio" name="theme" value="retro" checked={theme === 'retro'} onChange={() => setTheme('retro')} />레트로 모드</label>
          </div>
          <p>이 기기의 브라우저에 저장되며 로그인 전 화면에도 적용돼요.</p>
        </fieldset>
        <FontSizeSettings />
      </div>
    </main>
  )
  if (type === 'service-terms' || type === 'app-version') return (
    <main className="detail-shell settings-screen">
      <Header title={type === 'service-terms' ? '서비스 약관' : '앱 정보'} onBack={() => go('settings')} right={accountMenu}/>
      {type === 'service-terms' ? <div className="menu-list settings-menu">
        <button type="button" onClick={()=>setLegal('terms')}><span>이용약관</span><Icon name="chevron" /></button>
        <button type="button" onClick={()=>setLegal('privacy')}><span>개인정보처리방침</span><Icon name="chevron" /></button>
        <button type="button" onClick={()=>setLegal('opensource')}><span>오픈소스 라이선스</span><Icon name="chevron" /></button>
      </div> : <div className="settings-menu app-version-menu"><AppVersionInfo busy={busy} /><div className="menu-list app-info-links"><button type="button" onClick={()=>go('patch-notes')}><span>패치노트</span><Icon name="chevron" /></button></div></div>}
      <LegalNoticeDialog kind={legal} onClose={()=>setLegal(null)}/>
    </main>
  )
  return (
    <main className="detail-shell settings-screen">
      <Header title={type === 'account' ? '계정관리' : '설정'} onBack={() => go('my')} right={accountMenu}/>
      {type === 'account' ? <AccountManagement onEmailChange={()=>setEmailChange(true)}/> : <div className="settings-groups">
        <section className="settings-group" aria-label="화면"><h2>화면</h2><div className="menu-list">
          <button type="button" onClick={() => go('display-settings')}><span>화면 설정</span><Icon name="chevron" /></button>
        </div></section>
        <section className="settings-group" aria-label="약관"><h2>약관</h2><div className="menu-list">
          <button type="button" onClick={() => go('service-terms')}><span>서비스 약관</span><Icon name="chevron" /></button>
        </div></section>
        <section className="settings-group" aria-label="그 외 정보"><h2>그 외 정보</h2><div className="menu-list">
          <button type="button" onClick={() => go('app-version')}><span>앱 정보</span><Icon name="chevron" /></button>
        </div></section>
      </div>}
    </main>
  )
}
