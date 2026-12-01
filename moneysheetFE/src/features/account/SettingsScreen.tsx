import { useState } from 'react'
import LegalNoticeDialog from '../legal/LegalNoticeDialog'
import type { LegalDocumentKind } from '../legal/legalDocuments'
import { version as appVersion } from '../../../package.json'
import AccountManagement from './AccountManagement'
import type { Screen } from '../../types/navigation'
import Icon from '../../components/Icon'
import Header from '../../components/Header'

export default function SimpleSettings({ type, go }: { type: 'account' | 'settings'; go: (s: Screen) => void }) {
  const [legal,setLegal] = useState<LegalDocumentKind|null>(null)
  return (
    <main className="detail-shell settings-screen">
      <Header title={type === 'account' ? '계정관리' : '설정'} onBack={() => go('my')} />
      {type === 'account' ? <AccountManagement /> : <div className="menu-list settings-menu">
        <button type="button" onClick={()=>setLegal('terms')}><span>이용약관</span><Icon name="chevron" /></button>
        <button type="button" onClick={()=>setLegal('privacy')}><span>개인정보처리방침</span><Icon name="chevron" /></button>
        <button type="button" onClick={()=>setLegal('opensource')}><span>오픈소스 라이선스</span><Icon name="chevron" /></button>
        <div className="version">moneysheet 버전 {appVersion}</div>
      </div>}
      <LegalNoticeDialog kind={legal} onClose={()=>setLegal(null)}/>
    </main>
  )
}
