import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { useConfirmNavigation } from '../navigation/BackNavigation'
import { INSTALL_LABEL, INSTALL_WAITING_LABEL, useInstallAction } from '../pwa/AutoInstallPrompt'

export default function AppSettings({ openGuide, openCategories, openPaymentMethods, openLivingBudget, openFixed, disabled = false, inSidebar = false }: { inSidebar?: boolean; openGuide: () => void; openCategories?: () => void; openPaymentMethods?: () => void; openLivingBudget?: () => void; openFixed?: () => void; disabled?: boolean }) {
 const confirmNavigation = useConfirmNavigation()
 const [open, setOpen] = useState(false)
 const installation=useInstallAction()
 const waiting=installation.supported&&!installation.event&&!installation.manualRequired
 const container = useRef<HTMLDivElement>(null)
 const trigger = useRef<HTMLButtonElement>(null)
 const navigate = (action?: () => void, confirm = inSidebar) => {
  if (disabled || !action) return
  const move = () => { setOpen(false); trigger.current?.focus(); action() }
  if (confirm) confirmNavigation(move)
  else move()
 }
 useEffect(() => {
  if (!open) return
  const outside = (event: PointerEvent) => {
   if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false)
  }
  const escape = (event: KeyboardEvent) => {
   if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus() }
  }
  document.addEventListener('pointerdown', outside)
  document.addEventListener('keydown', escape)
  return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
 }, [open])
 return <div className="app-settings-dock" ref={container} onBlur={event => {
  if (event.relatedTarget instanceof Node && !container.current?.contains(event.relatedTarget)) setOpen(false)
 }}>
  <button ref={trigger} type="button" className="app-settings-trigger" aria-label="앱 설정" title="앱 설정" aria-expanded={open} aria-controls="app-settings-options" disabled={disabled} onClick={() => setOpen(value => !value)}><Icon name="settings" />{inSidebar && <span>앱 설정</span>}</button>
  {open && <nav id="app-settings-options" className="app-settings-dropdown" aria-label="앱 설정 항목">
   <button type="button" disabled={disabled || !openCategories} onClick={() => navigate(openCategories)}>카테고리 관리</button>
   {openPaymentMethods && <button type="button" disabled={disabled} onClick={() => navigate(openPaymentMethods, true)}>결제수단 관리</button>}
   {openFixed && <button type="button" disabled={disabled} onClick={() => navigate(openFixed, true)}>고정비 설정</button>}
   {openLivingBudget && <button type="button" disabled={disabled} onClick={() => navigate(openLivingBudget)}>생활 예산 설정</button>}
   <button type="button" disabled={disabled} onClick={() => { if (disabled) return; setOpen(false); trigger.current?.focus(); openGuide() }}>사용 가이드</button>
   <button type="button" hidden={!installation.eligible||installation.installed} disabled={disabled||installation.installing} onClick={() => { if (disabled||installation.installing) return; setOpen(false); trigger.current?.focus(); void installation.install() }}>{waiting?INSTALL_WAITING_LABEL:INSTALL_LABEL}</button>
  </nav>}
 </div>
}
