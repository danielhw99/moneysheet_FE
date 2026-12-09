import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import BannerAdminApp from './features/bannerAdmin/BannerAdminApp'
import './index.css'
import './styles/visual-theme.css'
import './theme/theme.css'
import './theme/retro.css'
import { initializeTheme } from './theme/theme'
import { initializeFontSize } from './theme/fontSize'

initializeTheme();initializeFontSize()
// Dedicated entry: no normal AuthProvider, session restoration, onboarding or financial queries.
createRoot(document.getElementById('root')!).render(<StrictMode><BannerAdminApp/></StrictMode>)
