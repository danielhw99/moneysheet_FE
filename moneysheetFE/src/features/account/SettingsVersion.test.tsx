import { AppVersionProvider } from '../../version/AppVersionProvider'
import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { version } from '../../../package.json'
import SettingsScreen from './SettingsScreen'
it('shows the current and latest release versions in MY settings',async()=>{
 render(<AppVersionProvider load={()=>Promise.resolve(version)}><SettingsScreen type="settings" go={vi.fn()}/></AppVersionProvider>)
 expect(await screen.findByText('최신 버전입니다.')).toBeInTheDocument();expect(screen.getAllByText(version)).toHaveLength(2)
})
