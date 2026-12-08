import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import AppSettings from '../components/AppSettings'
import { InstallPromptProvider } from './AutoInstallPrompt'

const label='Moneysheet 다운로드 (설치)'
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();localStorage.clear()})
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

it('waits for the Chrome installation event instead of showing manual instructions',async()=>{
 vi.stubGlobal('BeforeInstallPromptEvent',class extends Event {})
 const alert=vi.spyOn(window,'alert').mockImplementation(()=>{}),prompt=vi.fn().mockResolvedValue({outcome:'dismissed'})
 render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 const waiting=screen.getByRole('button',{name:'Moneysheet 다운로드 (설치 준비 중)'})
 expect(waiting).toBeDisabled();fireEvent.click(waiting);expect(alert).not.toHaveBeenCalled()
 const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt});act(()=>window.dispatchEvent(event))
 const ready=screen.getByRole('button',{name:label});expect(ready).toBeEnabled()
 await userEvent.click(ready);expect(prompt).toHaveBeenCalledOnce();expect(alert).not.toHaveBeenCalled()
})

it('offers usable manual installation after prompt failure instead of waiting or reusing the event',async()=>{
 vi.stubGlobal('BeforeInstallPromptEvent',class extends Event {})
 const alert=vi.spyOn(window,'alert').mockImplementation(()=>{}),prompt=vi.fn().mockRejectedValue(new Error('blocked'))
 render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
 const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt});act(()=>window.dispatchEvent(event))
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}));await userEvent.click(screen.getByRole('button',{name:label}))
 expect(alert).toHaveBeenCalledExactlyOnceWith('Android Chrome: 주소창 오른쪽 ⋮ → 앱 설치 또는 홈 화면에 추가\nSafari: 공유 → 홈 화면에 추가')
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 const manual=screen.getByRole('button',{name:label});expect(manual).toBeEnabled()
 expect(screen.queryByRole('button',{name:'Moneysheet 다운로드 (설치 준비 중)'})).not.toBeInTheDocument()
 await userEvent.click(manual);expect(prompt).toHaveBeenCalledOnce();expect(alert).toHaveBeenCalledTimes(2)
 const fresh=vi.fn().mockResolvedValue({outcome:'dismissed'}),next=new Event('beforeinstallprompt',{cancelable:true});Object.assign(next,{prompt:fresh});act(()=>window.dispatchEvent(next))
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}));await userEvent.click(screen.getByRole('button',{name:label}))
 expect(fresh).toHaveBeenCalledOnce();expect(alert).toHaveBeenCalledTimes(2)
})
