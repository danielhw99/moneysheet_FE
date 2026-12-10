import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import PromotionCarousel from '../../src/features/promotions/PromotionCarousel'
import { InstallPromptProvider } from '../../src/pwa/AutoInstallPrompt'
import { PromotionVisibilityProvider } from '../../src/features/promotions/PromotionVisibility'
import '../../src/index.css'
import '../../src/styles/visual-theme.css'
import '../../src/theme/theme.css'
import '../../src/theme/retro.css'
function Fixture(){
 const [screen,setScreen]=useState('금융 화면 유지'),heading=useRef<HTMLHeadingElement>(null)
 const params=new URLSearchParams(location.search),placement=params.get('placement')==='daily'?'daily':'home'
 const width=params.get('width')==='80'?80:96
 return <main className="prototype" style={{padding:16}}><h1 ref={heading} tabIndex={-1}>{screen}</h1><div style={placement==='daily'?{width,height:218}:undefined}><PromotionCarousel placement={placement} source="api" fallbackFocusRef={heading} onOpenSettings={()=>setScreen('화면 설정')} onOpenRelease={version=>setScreen(version)}/></div></main>
}
createRoot(document.getElementById('root')!).render(<InstallPromptProvider><PromotionVisibilityProvider><Fixture/></PromotionVisibilityProvider></InstallPromptProvider>)
