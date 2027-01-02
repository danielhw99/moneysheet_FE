import type { ReactNode } from 'react'
import ProfileAvatar from '../features/account/ProfileAvatar'
import { useAuth } from '../features/auth/AuthProvider'
import { useTheme } from '../theme/theme'
import type { Screen } from '../types/navigation'
import Icon, { type IconName } from './Icon'

const ledger = [
  ['home', 'calendar', '달력'],
  ['daily', 'daily', 'Daily'],
  ['monthly', 'monthly', 'Monthly'],
  ['analysis', 'pie', '월별 분석'],
] as const
const budget = [
  ['basic', 'wallet', '기본지출'],
  ['extra', 'outgoing', '그 외 지출'],
  ['income', 'incoming', '수입'],
] as const

export default function DesktopNav({ screen, section, go, settings, disabled }: {
  screen: Screen; section: Screen; go: (screen: Screen) => void; settings: ReactNode; disabled: boolean
}) {
  const { profile } = useAuth()
  const theme = useTheme()
  const active = screen === 'basic-fixed' || screen === 'basic-living' ? 'basic'
    : [...ledger, ...budget].some(([key]) => key === screen) || screen === 'display-settings' ? screen : section
  const item = ([key, icon, label]: readonly [Screen, IconName, string]) => (
    <button key={key} type="button" data-discard-input disabled={disabled} aria-current={active === key ? 'page' : undefined} onClick={() => go(key)}>
      <Icon name={icon} /><span>{label}</span>
    </button>
  )
  return <nav className="desktop-nav" aria-label="주 메뉴">
    <div className="desktop-links">
      <img className="desktop-brand" src={import.meta.env.BASE_URL + `brand/moneysheet-logo${theme === 'dark' ? '-dark' : ''}.svg`} alt="머니시트 Moneysheet" width="1200" height="360" />
      <h2>가계부</h2>
      {ledger.map(item)}
      <h2>월간 장부</h2>
      {budget.map(item)}
    </div>
    <div className="desktop-tools">
      {item(['display-settings', 'display', '화면 설정'])}
      {settings}
      {profile && <button type="button" className="desktop-profile" data-discard-input disabled={disabled} aria-current={active === 'my' ? 'page' : undefined} onClick={() => go('my')}>
        <ProfileAvatar url={profile.avatarUrl} nickname={profile.nickname}/>
        <span><b>{profile.nickname}</b><small>마이페이지</small></span>
        <Icon name="chevron" size={16}/>
      </button>}
    </div>
  </nav>
}
