import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { version } from '../../../package.json'
import SettingsScreen from './SettingsScreen'
it('shows the release version from package.json in MY settings',()=>{
 render(<SettingsScreen type="settings" go={vi.fn()}/>)
 expect(screen.getByText(`moneysheet 버전 ${version}`)).toBeInTheDocument()
})
