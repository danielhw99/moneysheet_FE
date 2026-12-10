import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import BottomNav from '../../src/components/BottomNav'
import type { Screen } from '../../src/types/navigation'
import '../../src/index.css'
import '../../src/styles/visual-theme.css'
import '../../src/theme/theme.css'
import '../../src/theme/retro.css'

function Fixture() {
 const [screen, setScreen]=useState<Screen>('daily')
 return <div className="prototype"><div className="phone-frame signed-in-frame">
  <div className="workspace-content with-workspace-nav">
   <form aria-label="테스트 입력" style={{height:'100%',overflowY:'auto',padding:16}} onSubmit={event=>event.preventDefault()}>
    <label>금액<input inputMode="numeric" aria-label="금액"/></label>
    <label>메모<textarea aria-label="메모"/></label>
    <div style={{height:900}}/>
    <button type="submit">저장</button>
   </form>
   <BottomNav screen={screen} go={setScreen}/>
  </div>
 </div></div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><Fixture/></StrictMode>)
