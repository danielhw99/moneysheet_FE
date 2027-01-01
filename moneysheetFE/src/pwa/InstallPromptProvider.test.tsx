import { mockDialog } from '../test/mockDialog'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { InstallPromptProvider, useInstallPrompt } from './AutoInstallPrompt'

mockDialog()
beforeEach(()=>{vi.spyOn(navigator,'userAgent','get').mockReturnValue('Android');vi.spyOn(window,'alert').mockImplementation(()=>{})})
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();localStorage.clear()})
function Probe(){const state=useInstallPrompt()!;return <><button onClick={()=>void state.install()}>install</button><output>{state.installed?'installed':'browser'}</output></>}
function send(prompt:()=>Promise<{outcome:'accepted'|'dismissed'}>){const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt});act(()=>window.dispatchEvent(event));return event}

it('consumes an event once even before React commits concurrent clicks',async()=>{
 let finish!:(value:{outcome:'accepted'|'dismissed'})=>void
 const prompt=vi.fn(()=>new Promise<{outcome:'accepted'|'dismissed'}>(resolve=>{finish=resolve}))
 render(<InstallPromptProvider><Probe/></InstallPromptProvider>);send(prompt)
 act(()=>{fireEvent.click(screen.getByText('install'));fireEvent.click(screen.getByText('install'))})
 expect(prompt).toHaveBeenCalledTimes(1)
 await act(async()=>finish({outcome:'accepted'}))
})

it('does not report an accepted prompt as completed installation before appinstalled',async()=>{
 render(<InstallPromptProvider><Probe/></InstallPromptProvider>)
 const event=send(vi.fn().mockResolvedValue({outcome:'accepted'}))
 expect(event.defaultPrevented).toBe(true)
 await act(async()=>fireEvent.click(screen.getByText('install')))
 expect(screen.getByText('browser')).toBeInTheDocument()
 act(()=>window.dispatchEvent(new Event('appinstalled')))
 expect(screen.getByText('installed')).toBeInTheDocument()
})

it('uses a fresh event after cancellation or failure without reusing the old one',async()=>{
 render(<InstallPromptProvider><Probe/></InstallPromptProvider>)
 for(const prompt of [vi.fn().mockResolvedValue({outcome:'dismissed'}),vi.fn().mockRejectedValue(new Error('unavailable'))]){
  send(prompt);await act(async()=>fireEvent.click(screen.getByText('install')))
  await act(async()=>fireEvent.click(screen.getByText('install')))
  expect(prompt).toHaveBeenCalledTimes(1);expect(screen.getByText('browser')).toBeInTheDocument()
 }
})

it('consumes an installation event captured before the provider mounted',async()=>{
 const prompt=vi.fn().mockResolvedValue({outcome:'dismissed'})
 const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt})
 Object.assign(window,{__moneysheetInstall:{event}})
 try {
  render(<InstallPromptProvider><Probe/></InstallPromptProvider>)
  await act(async()=>fireEvent.click(screen.getByText('install')))
  expect(prompt).toHaveBeenCalledOnce();expect(window.alert).not.toHaveBeenCalled()
  expect((window as Window & {__moneysheetInstall:{event:Event|null}}).__moneysheetInstall.event).toBeNull()
 }finally{Reflect.deleteProperty(window,'__moneysheetInstall')}
})
