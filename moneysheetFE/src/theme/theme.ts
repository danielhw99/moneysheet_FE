import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
const storageKey = 'moneysheet.theme'
const listeners = new Set<() => void>()
const normalize = (value: unknown): Theme => value === 'dark' ? 'dark' : 'light'

function readPreference(): Theme {
 try { return normalize(window.localStorage.getItem(storageKey)) } catch { return 'light' }
}

function applyTheme(theme: Theme) {
 document.documentElement.dataset.theme = theme
 document.documentElement.style.colorScheme = theme
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#18181a' : '#ffffff')
 listeners.forEach(listener => listener())
}

export function initializeTheme() { applyTheme(readPreference()) }

export function setTheme(theme: Theme) {
 try { window.localStorage.setItem(storageKey, theme) } catch { /* Keep the choice for this page when storage is blocked. */ }
 applyTheme(theme)
}

function subscribe(listener: () => void) {
 listeners.add(listener)
 const onStorage = (event: StorageEvent) => {
  if ((event.key === storageKey || event.key === null) && event.storageArea === window.localStorage) initializeTheme()
 }
 window.addEventListener('storage', onStorage)
 return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage) }
}

export function useTheme(): Theme {
 return useSyncExternalStore(subscribe, () => normalize(document.documentElement.dataset.theme), () => 'light')
}
