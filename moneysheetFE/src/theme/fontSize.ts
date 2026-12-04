import { useSyncExternalStore } from 'react'

export const fontSizeSteps = [-2, -1, 0, 1, 2, 3] as const
export type FontSizeStep = typeof fontSizeSteps[number]
const storageKey = 'moneysheet.fontSizeStep'
const listeners = new Set<() => void>()
let current: FontSizeStep = 0
let watchingStorage = false
const normalize = (value: unknown): FontSizeStep => fontSizeSteps.find(step => String(step) === String(value)) ?? 0

function apply(step: FontSizeStep) {
 current = step
 document.documentElement.style.setProperty('--font-size-adjustment', `${step}px`)
 listeners.forEach(listener => listener())
}
function onStorage(event: StorageEvent) {
 if ((event.key === storageKey || event.key === null) && event.storageArea === window.localStorage) initializeFontSize()
}
export function initializeFontSize() {
 try { apply(normalize(window.localStorage.getItem(storageKey))) } catch { apply(0) }
 if (!watchingStorage) { window.addEventListener('storage', onStorage); watchingStorage = true }
}
export function setFontSizeStep(step: number) {
 const value = normalize(step)
 try { window.localStorage.setItem(storageKey, String(value)) } catch { /* Keep the current page usable. */ }
 apply(value)
}
function subscribe(listener: () => void) {
 listeners.add(listener)
 return () => { listeners.delete(listener) }
}
export function useFontSizeStep(): FontSizeStep {
 return useSyncExternalStore(subscribe, () => current, () => 0)
}

if (import.meta.hot) import.meta.hot.dispose(() => {
 window.removeEventListener('storage', onStorage)
 watchingStorage = false
})
