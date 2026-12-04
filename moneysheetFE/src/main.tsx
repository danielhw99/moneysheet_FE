import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './styles/visual-theme.css'
import './theme/theme.css'
import './theme/retro.css'
import { initializeTheme } from './theme/theme'
import { initializeFontSize } from './theme/fontSize'

initializeTheme()
initializeFontSize()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
