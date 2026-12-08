import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import AppSettings from '../components/AppSettings'
import { InstallPromptProvider } from './AutoInstallPrompt'

const label='Moneysheet 다운로드 (설치)'
afterEach(()=>{vi.restoreAllMocks();localStorage.clear()})
it('opens a short browser alert without a custom dialog when installation is unsupported',async()=>{
 const alert=vi.spyOn(window,'alert').mockImplementation(()=>{})
 render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
 const trigger=screen.getByRole('button',{name:'앱 설정'})
 await userEvent.click(trigger);await userEvent.click(screen.getByRole('button',{name:label}))
 expect(alert).toHaveBeenCalledExactlyOnceWith('Android Chrome: 주소창 오른쪽 ⋮ → 앱 설치 또는 홈 화면에 추가\nSafari: 공유 → 홈 화면에 추가')
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
 expect(trigger).toHaveFocus()
})
it('calls a prepared browser prompt only when the download button is clicked',async()=>{
 const alert=vi.spyOn(window,'alert').mockImplementation(()=>{}),prompt=vi.fn().mockResolvedValue({outcome:'dismissed'})
 render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
 const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt});act(()=>window.dispatchEvent(event))
 expect(prompt).not.toHaveBeenCalled()
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}));await userEvent.click(screen.getByRole('button',{name:label}))
 expect(prompt).toHaveBeenCalledOnce();expect(alert).not.toHaveBeenCalled()
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('prevents installation while saving and hides the action after appinstalled',async()=>{
 const alert=vi.spyOn(window,'alert').mockImplementation(()=>{})
 const tree=(disabled:boolean)=><InstallPromptProvider><AppSettings disabled={disabled} openGuide={()=>{}}/></InstallPromptProvider>
 const view=render(tree(false));await userEvent.click(screen.getByRole('button',{name:'앱 설정'}));view.rerender(tree(true))
 const button=screen.getByRole('button',{name:label});expect(button).toBeDisabled();fireEvent.click(button);expect(alert).not.toHaveBeenCalled()
 view.rerender(tree(false));act(()=>window.dispatchEvent(new Event('appinstalled')))
 expect(screen.queryByRole('button',{name:label})).not.toBeInTheDocument()
})


it('recognizes iOS standalone mode and hides the installation action',async()=>{
 const previous=Object.getOwnPropertyDescriptor(navigator,'standalone')
 Object.defineProperty(navigator,'standalone',{configurable:true,value:true})
 try {
  render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
  await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
  expect(screen.queryByRole('button',{name:label})).not.toBeInTheDocument()
 }finally{
  if(previous)Object.defineProperty(navigator,'standalone',previous)
  else delete (navigator as Navigator & {standalone?:boolean}).standalone
 }
})
