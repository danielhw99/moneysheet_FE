import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeFontSize, setFontSizeStep, useFontSizeStep } from './fontSize'
import SettingsScreen from '../features/account/SettingsScreen'
const key='moneysheet.fontSizeStep'
beforeEach(()=>{localStorage.clear();initializeFontSize()})
afterEach(()=>vi.restoreAllMocks())
it('defaults to 0, restores all supported steps, and rejects damaged preferences',()=>{
 expect(document.documentElement.style.getPropertyValue('--font-size-adjustment')).toBe('0px')
 for(const value of [-2,-1,0,1,2,3]){localStorage.setItem(key,String(value));initializeFontSize();expect(document.documentElement.style.getPropertyValue('--font-size-adjustment')).toBe(`${value}px`)}
 for(const value of ['4','-3','1.5','1.0','NaN','large','null','']){localStorage.setItem(key,value);initializeFontSize();expect(document.documentElement.style.getPropertyValue('--font-size-adjustment')).toBe('0px')}
 const main=readFileSync('src/main.tsx','utf8');expect(main.indexOf('initializeFontSize()')).toBeGreaterThan(-1);expect(main.indexOf('initializeFontSize()')).toBeLessThan(main.indexOf('createRoot('))
})
it('provides limits, preview, slider, reset and restored selection after screen remount',()=>{
 const view=render(<SettingsScreen type="display-settings" go={vi.fn()}/>)
 const slider=screen.getByRole('slider',{name:'글씨 크기'})
 expect(slider).toHaveValue('0');expect(screen.getByText('머니시트로 내 돈의 흐름을 확인하세요.')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'글씨 크게'}));expect(slider).toHaveValue('1');expect(localStorage.getItem(key)).toBe('1')
 fireEvent.change(slider,{target:{value:'3'}});expect(screen.getByRole('button',{name:'글씨 크게'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'글씨 작게'})).toBeEnabled()
 fireEvent.change(slider,{target:{value:'-2'}});expect(screen.getByRole('button',{name:'글씨 작게'})).toBeDisabled()
 view.unmount();render(<SettingsScreen type="display-settings" go={vi.fn()}/>)
 expect(screen.getByRole('slider',{name:'글씨 크기'})).toHaveValue('-2')
 fireEvent.click(screen.getByRole('button',{name:'기본 크기로 복원'}));expect(screen.getByRole('slider',{name:'글씨 크기'})).toHaveValue('0')
})
it('keeps changes in memory when storage fails and handles invalid setter values safely',()=>{
 vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw new Error('blocked')})
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('blocked')})
 initializeFontSize();render(<SettingsScreen type="display-settings" go={vi.fn()}/>)
 fireEvent.click(screen.getByRole('button',{name:'글씨 크게'}));expect(screen.getByRole('slider',{name:'글씨 크기'})).toHaveValue('1')
 for(const value of [4,-3,1.5,NaN]){act(()=>setFontSizeStep(value));expect(screen.getByRole('slider',{name:'글씨 크기'})).toHaveValue('0')}
})
it('updates subscribers when another tab changes or clears the preference',()=>{
 function Consumer(){return <output>{useFontSizeStep()}</output>}
 render(<Consumer/>);localStorage.setItem(key,'2')
 act(()=>window.dispatchEvent(new StorageEvent('storage',{key,storageArea:localStorage})));expect(screen.getByText('2')).toBeInTheDocument()
 localStorage.removeItem(key)
 act(()=>window.dispatchEvent(new StorageEvent('storage',{key:null,storageArea:localStorage})));expect(screen.getByText('0')).toBeInTheDocument()
})

it('applies another tab preference while the settings screen is closed',()=>{
 initializeFontSize();localStorage.setItem(key,'3')
 window.dispatchEvent(new StorageEvent('storage',{key,storageArea:localStorage}))
 expect(document.documentElement.style.getPropertyValue('--font-size-adjustment')).toBe('3px')
})
