import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeTheme, setTheme, useTheme } from './theme'
import SettingsScreen from '../features/account/SettingsScreen'

beforeEach(() => {
 localStorage.clear()
 document.head.innerHTML = '<meta name="theme-color" content="#ffffff">'
 initializeTheme()
})
afterEach(() => vi.restoreAllMocks())

it('defaults to light, restores dark and falls back for an invalid stored value', () => {
 expect(document.documentElement.dataset.theme).toBe('light')
 localStorage.setItem('moneysheet.theme', 'dark')
 initializeTheme()
 expect(document.documentElement.dataset.theme).toBe('dark')
 expect(document.documentElement.style.colorScheme).toBe('dark')
 expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content', '#18181a')
 localStorage.setItem('moneysheet.theme', 'invalid')
 initializeTheme()
 expect(document.documentElement.dataset.theme).toBe('light')
})

it('changes the mode in settings and preserves it when settings remount', () => {
 const { unmount } = render(<SettingsScreen type="display-settings" go={() => {}} />)
 fireEvent.click(screen.getByRole('radio', { name: '다크 모드' }))
 expect(document.documentElement.dataset.theme).toBe('dark')
 expect(localStorage.getItem('moneysheet.theme')).toBe('dark')
 unmount()
 render(<SettingsScreen type="display-settings" go={() => {}} />)
 expect(screen.getByRole('radio', { name: '다크 모드' })).toBeChecked()
 fireEvent.click(screen.getByRole('radio', { name: '라이트 모드' }))
 expect(document.documentElement.dataset.theme).toBe('light')
})

it('keeps switching in memory when browser storage is unavailable', () => {
 vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
 vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
 expect(() => initializeTheme()).not.toThrow()
 render(<SettingsScreen type="display-settings" go={() => {}} />)
 fireEvent.click(screen.getByRole('radio', { name: '다크 모드' }))
 expect(screen.getByRole('radio', { name: '다크 모드' })).toBeChecked()
 expect(document.documentElement.dataset.theme).toBe('dark')
})

it('notifies all mounted consumers and follows another tab changing the preference', () => {
 function Consumer() { return <output>{useTheme()}</output> }
 render(<><Consumer /><Consumer /></>)
 act(() => setTheme('dark'))
 expect(screen.getAllByText('dark')).toHaveLength(2)
 localStorage.setItem('moneysheet.theme', 'light')
 act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'moneysheet.theme', storageArea: localStorage })))
 expect(screen.getAllByText('light')).toHaveLength(2)
})

it('applies the saved theme before the application module and handles blocked storage at startup', () => {
 const html = readFileSync('index.html', 'utf8')
 const themeScriptPosition = html.indexOf('src="/theme-init.js"')
 const appScriptPosition = html.indexOf('src="/src/main.tsx"')
 expect(themeScriptPosition).toBeGreaterThanOrEqual(0)
 expect(appScriptPosition).toBeGreaterThanOrEqual(0)
 expect(themeScriptPosition).toBeLessThan(appScriptPosition)
 const boot = new Function('window', 'document', readFileSync('public/theme-init.js', 'utf8'))
 localStorage.setItem('moneysheet.theme', 'dark')
 boot(window, document)
 expect(document.documentElement.dataset.theme).toBe('dark')
 vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
 expect(() => boot(window, document)).not.toThrow()
 expect(document.documentElement.dataset.theme).toBe('light')
})

it('opens display settings from the settings list', () => {
 const go = vi.fn()
 render(<SettingsScreen type="settings" go={go} />)
 fireEvent.click(screen.getByRole('button', { name: '화면 설정' }))
 expect(go).toHaveBeenCalledWith('display-settings')
 expect(screen.queryByRole('radio')).toBeNull()
})


it('selects retro, restores it and returns to the existing light and dark modes',()=>{
 const view=render(<SettingsScreen type="display-settings" go={()=>{}}/>)
 fireEvent.click(screen.getByRole('radio',{name:'레트로 모드'}))
 expect(screen.getByRole('radio',{name:'레트로 모드'})).toBeChecked()
 expect(localStorage.getItem('moneysheet.theme')).toBe('retro')
 expect(document.documentElement.dataset.theme).toBe('retro')
 expect(document.documentElement.style.colorScheme).toBe('light')
 expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content','#e8dfcb')
 view.unmount();initializeTheme()
 render(<SettingsScreen type="display-settings" go={()=>{}}/>)
 expect(screen.getByRole('radio',{name:'레트로 모드'})).toBeChecked()
 fireEvent.click(screen.getByRole('radio',{name:'다크 모드'}))
 expect(document.documentElement.style.colorScheme).toBe('dark')
 fireEvent.click(screen.getByRole('radio',{name:'라이트 모드'}))
 expect(document.documentElement.dataset.theme).toBe('light')
})
it('boots the saved retro theme before React and matches the runtime native palette',()=>{
 const boot=new Function('window','document',readFileSync('public/theme-init.js','utf8'))
 localStorage.setItem('moneysheet.theme','retro');boot(window,document)
 expect(document.documentElement.dataset.theme).toBe('retro')
 expect(document.documentElement.style.colorScheme).toBe('light')
 expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute('content','#e8dfcb')
 initializeTheme()
 expect(document.documentElement.dataset.theme).toBe('retro')
})
it('applies another tab mode and clear while settings is not mounted',()=>{
 localStorage.setItem('moneysheet.theme','retro')
 window.dispatchEvent(new StorageEvent('storage',{key:'moneysheet.theme',storageArea:localStorage}))
 expect(document.documentElement.dataset.theme).toBe('retro')
 localStorage.clear()
 window.dispatchEvent(new StorageEvent('storage',{key:null,storageArea:localStorage}))
 expect(document.documentElement.dataset.theme).toBe('light')
})
it('keeps retro usable when preference writes are blocked',()=>{
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('blocked')})
 render(<SettingsScreen type="display-settings" go={()=>{}}/>)
 fireEvent.click(screen.getByRole('radio',{name:'레트로 모드'}))
 expect(screen.getByRole('radio',{name:'레트로 모드'})).toBeChecked()
 expect(document.documentElement.dataset.theme).toBe('retro')
})
