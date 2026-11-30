import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { InstallPromptProvider, AutoInstallPrompt } from './AutoInstallPrompt'

beforeEach(()=>{
 vi.useFakeTimers();localStorage.clear()
 Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Android Chrome'})
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()})))
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}
})
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()})
const view=(allowed=true)=><InstallPromptProvider><AutoInstallPrompt allowed={allowed}/></InstallPromptProvider>
const settle=()=>act(()=>vi.advanceTimersByTime(1200))
it('shows mobile instructions and persists a seven-day dismissal',()=>{
 const ui=render(view());settle()
 expect(screen.getByRole('dialog',{name:'MoneySheet를 앱으로 사용해 보세요'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'나중에'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 ui.unmount();render(view());settle();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('does not interrupt loading or a standalone app',()=>{
 const ui=render(view(false));settle();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 ui.unmount();vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})))
 render(view());settle();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('captures an early install event, calls it only on click and closes after acceptance',async()=>{
 render(view());const event=new Event('beforeinstallprompt',{cancelable:true})
 const prompt=vi.fn().mockResolvedValue({outcome:'accepted'})
 Object.assign(event,{prompt});act(()=>window.dispatchEvent(event));settle()
 expect(prompt).not.toHaveBeenCalled();expect(event.defaultPrevented).toBe(true)
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'앱 설치'})))
 expect(prompt).toHaveBeenCalledTimes(1);expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('opens existing manual instructions when a native install prompt is unavailable',async()=>{
 render(view());settle()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'설치 방법 보기'})))
 expect(screen.getByRole('alertdialog',{name:'홈 화면에 MoneySheet 추가'})).toBeInTheDocument()
})
it('does not cover an already-open modal',()=>{
 render(<InstallPromptProvider><dialog open>편집 중</dialog><AutoInstallPrompt allowed/></InstallPromptProvider>);settle()
 expect(screen.queryByRole('dialog',{name:'MoneySheet를 앱으로 사용해 보세요'})).not.toBeInTheDocument()
})
it('closes when installation is completed elsewhere',()=>{
 render(view());settle();act(()=>window.dispatchEvent(new Event('appinstalled')))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('can remind again after seven days',()=>{
 localStorage.setItem('moneysheet:install-remind-after:v1',String(Date.now()-1))
 render(view());settle();expect(screen.getByRole('dialog')).toBeInTheDocument()
})
it('suppresses iOS standalone and desktop browser prompts',()=>{
 Object.defineProperty(navigator,'standalone',{configurable:true,value:true})
 const ui=render(view());settle();expect(screen.queryByRole('dialog')).not.toBeInTheDocument();ui.unmount()
 Object.defineProperty(navigator,'standalone',{configurable:true,value:false})
 Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Windows Chrome'})
 render(view());settle();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('falls back to instructions when a captured browser prompt fails',async()=>{
 render(view());const event=new Event('beforeinstallprompt',{cancelable:true})
 Object.assign(event,{prompt:vi.fn().mockRejectedValue(new Error('not available'))})
 act(()=>window.dispatchEvent(event));settle()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'앱 설치'})))
 expect(screen.getByRole('alertdialog',{name:'홈 화면에 MoneySheet 추가'})).toBeInTheDocument()
})

it('does not cover a modal opened after the reminder timer was scheduled',()=>{
 const ui=(modal:boolean)=><InstallPromptProvider>{modal&&<dialog open>새 팝업</dialog>}<AutoInstallPrompt allowed/></InstallPromptProvider>
 const v=render(ui(false));act(()=>vi.advanceTimersByTime(600));v.rerender(ui(true));settle()
 expect(screen.queryByRole('dialog',{name:'MoneySheet를 앱으로 사용해 보세요'})).not.toBeInTheDocument()
})
it('dismisses a declined native prompt without reusing its event',async()=>{
 const prompt=vi.fn().mockResolvedValue({outcome:'dismissed'}),event=new Event('beforeinstallprompt',{cancelable:true})
 Object.assign(event,{prompt});render(view());act(()=>window.dispatchEvent(event));settle()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'앱 설치'})))
 settle();expect(prompt).toHaveBeenCalledOnce();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('uses a fresh event after a rejected prompt and a later eligible visit',async()=>{
 const v=render(view()),first=vi.fn().mockRejectedValue(new Error('rejected'))
 const send=(prompt:()=>Promise<unknown>)=>{const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt});act(()=>window.dispatchEvent(event))}
 send(first);settle();await act(async()=>fireEvent.click(screen.getByRole('button',{name:'앱 설치'})))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'확인'})));v.unmount()
 act(()=>vi.advanceTimersByTime(8*24*60*60*1000));render(view())
 const second=vi.fn().mockResolvedValue({outcome:'accepted'});send(second);settle()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'앱 설치'})))
 expect(first).toHaveBeenCalledOnce();expect(second).toHaveBeenCalledOnce()
})
