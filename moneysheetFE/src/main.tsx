import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import {isGooglePopupReturn} from './features/auth/googleLoginPopup'
import './index.css'
import './styles/visual-theme.css'
import './theme/theme.css'
import './theme/retro.css'
import { initializeTheme } from './theme/theme'
import { initializeFontSize } from './theme/fontSize'

initializeTheme()
initializeFontSize()

if(isGooglePopupReturn()){
 const root=document.getElementById('root')!
 root.setAttribute('role','status')
 root.textContent='Google 확인을 마쳤어요. 원래 창으로 돌아가 주세요.'
}else ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
