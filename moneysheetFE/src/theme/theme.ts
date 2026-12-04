import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark' | 'retro'
const storageKey = 'moneysheet.theme'
const listeners = new Set<() => void>()
const normalize = (value: unknown): Theme => value === 'dark' || value === 'retro' ? value : 'light'

function readPreference(): Theme {
 try { return normalize(window.localStorage.getItem(storageKey)) } catch { return 'light' }
}

function applyTheme(theme: Theme) {
 document.documentElement.dataset.theme = theme
 document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light'
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#18181a' : theme === 'retro' ? '#e8dfcb' : '#ffffff')
 listeners.forEach(listener => listener())
}

let watchingStorage = false
function onStorage(event: StorageEvent) {
 if ((event.key === storageKey || event.key === null) && event.storageArea === window.localStorage) initializeTheme()
}

export function initializeTheme() {
 applyTheme(readPreference())
 if (!watchingStorage) {
  window.addEventListener('storage', onStorage)
  watchingStorage = true
 }
}

if (import.meta.hot) import.meta.hot.dispose(() => {
 window.removeEventListener('storage', onStorage)
 watchingStorage = false
})

export function setTheme(theme: Theme) {
 try { window.localStorage.setItem(storageKey, theme) } catch { /* Keep the choice for this page when storage is blocked. */ }
 applyTheme(theme)
}

function subscribe(listener: () => void) {
 listeners.add(listener)
 return () => { listeners.delete(listener) }
}

export function useTheme(): Theme {
 return useSyncExternalStore(subscribe, () => normalize(document.documentElement.dataset.theme), () => 'light')
}
