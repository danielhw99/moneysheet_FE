import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import {isGooglePopupReturn} from './features/auth/googleLoginPopup'
import './index.css'
import './styles/visual-theme.css'
import './theme/theme.css'
import './theme/retro.css'
import './styles/desktop.css'
import { initializeTheme } from './theme/theme'
import { initializeFontSize } from './theme/fontSize'

initializeTheme()
initializeFontSize()

const root=document.getElementById('root')!
const renderApp=()=>{
 root.removeAttribute('role')
 ReactDOM.createRoot(root).render(<React.StrictMode><App /></React.StrictMode>)
}
if(isGooglePopupReturn()){
 root.setAttribute('role','status')
 root.textContent='Google 확인을 마쳤어요. 원래 창으로 돌아가 주세요.'
 const timer=window.setInterval(()=>{
  if(!isGooglePopupReturn()){window.clearInterval(timer);renderApp()}
 },400)
 window.addEventListener('pagehide',()=>window.clearInterval(timer),{once:true})
}else renderApp()
