import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AppSettings from '../components/AppSettings'
import PromotionCarousel from '../features/promotions/PromotionCarousel'
import { mockDialog } from '../test/mockDialog'
import { InstallPromptProvider, useInstallAction } from './AutoInstallPrompt'

mockDialog()
const label='Moneysheet 다운로드 (설치)'
beforeEach(()=>vi.spyOn(navigator,'userAgent','get').mockReturnValue('Android'))
afterEach(()=>{Reflect.deleteProperty(navigator,'maxTouchPoints');vi.unstubAllGlobals();vi.restoreAllMocks()})
function send(prompt=vi.fn().mockResolvedValue({outcome:'dismissed'})){
 const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt});act(()=>window.dispatchEvent(event));return prompt
}
async function openInstall(){await userEvent.click(screen.getByRole('button',{name:'앱 설정'}));await userEvent.click(screen.getByRole('button',{name:label}))}
it.each(['Android','iPhone','Macintosh'])('shows platform-specific common instructions and restores focus: %s',async ua=>{
 vi.spyOn(navigator,'userAgent','get').mockReturnValue(ua)
 Object.defineProperty(navigator,'maxTouchPoints',{configurable:true,value:ua==='Macintosh'?5:0})
 const alert=vi.spyOn(window,'alert').mockImplementation(()=>{})
 render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
 await openInstall()
 const dialog=screen.getByRole('alertdialog',{name:'머니시트를 홈 화면에 추가해 보세요'})
 expect(dialog).toHaveTextContent(ua==='Android'?'브라우저 메뉴(⋮)':'Safari에서 공유 버튼')
 expect(alert).not.toHaveBeenCalled()
 await userEvent.click(screen.getByRole('button',{name:'확인'}))
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
 expect(screen.getByRole('button',{name:'앱 설정'})).toHaveFocus()
})
it('only invokes a native prompt on a click and suppresses duplicate clicks',async()=>{
 let finish!:(v:{outcome:string})=>void
 const prompt=vi.fn(()=>new Promise<{outcome:string}>(resolve=>{finish=resolve}))
 render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
 send(prompt);expect(prompt).not.toHaveBeenCalled()
 await openInstall();expect(prompt).toHaveBeenCalledOnce()
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
 await act(async()=>finish({outcome:'dismissed'}))
})
it('offers manual help before the native event and still uses a later event',async()=>{
 vi.stubGlobal('BeforeInstallPromptEvent',class extends Event {})
 render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 expect(screen.getByRole('button',{name:'Moneysheet 다운로드 (설치 방법 보기)'})).toBeEnabled()
 await userEvent.click(screen.getByRole('button',{name:'Moneysheet 다운로드 (설치 방법 보기)'}))
 expect(screen.getByRole('alertdialog')).toHaveTextContent('브라우저 메뉴(⋮)')
 await userEvent.click(screen.getByRole('button',{name:'확인'}))
 const prompt=send(vi.fn().mockRejectedValue(new Error('blocked')))
 await openInstall()
 expect(screen.getByRole('alertdialog')).toBeInTheDocument()
 await userEvent.click(screen.getByRole('button',{name:'확인'}))
 await openInstall();expect(prompt).toHaveBeenCalledOnce()
 expect(screen.getByRole('alertdialog')).toBeInTheDocument()
 act(()=>window.dispatchEvent(new Event('appinstalled')))
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})
it('blocks installation during saving and hides the entry after installation',async()=>{
 const tree=(disabled:boolean)=><InstallPromptProvider><AppSettings disabled={disabled} openGuide={()=>{}}/></InstallPromptProvider>
 const view=render(tree(false));await userEvent.click(screen.getByRole('button',{name:'앱 설정'}));view.rerender(tree(true))
 const button=screen.getByRole('button',{name:label});expect(button).toBeDisabled();fireEvent.click(button)
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
 view.rerender(tree(false));act(()=>window.dispatchEvent(new Event('appinstalled')))
 expect(screen.queryByRole('button',{name:label})).not.toBeInTheDocument()
})
it('hides installation in iOS standalone mode',async()=>{
 Object.defineProperty(navigator,'standalone',{configurable:true,value:true})
 try{
  render(<InstallPromptProvider><AppSettings openGuide={()=>{}}/></InstallPromptProvider>)
  await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
  expect(screen.queryByRole('button',{name:label})).not.toBeInTheDocument()
 }finally{Reflect.deleteProperty(navigator,'standalone')}
})
it.each(['Windows NT 10.0','Macintosh','X11; Linux x86_64'])('hides desktop settings, static and API install banners and ignores install actions: %s',async ua=>{
 vi.spyOn(navigator,'userAgent','get').mockReturnValue(ua)
 function Probe(){const install=useInstallAction();return <button onClick={()=>void install.install()}>force install</button>}
 render(<InstallPromptProvider><Probe/><AppSettings openGuide={()=>{}}/><PromotionCarousel onOpenRelease={()=>{}}/><PromotionCarousel placement="daily" onOpenRelease={()=>{}} items={[{id:'remote',kind:'install',tone:'remote',title:'설치 안내',description:'',image:'/test.png',remote:{imageAlt:'설치'}}]}/></InstallPromptProvider>)
 const prompt=send()
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 expect(screen.queryByRole('button',{name:/다운로드|설치 안내|Moneysheet Download/})).not.toBeInTheDocument()
 expect(document.querySelector('[data-tone="install"]')).not.toBeInTheDocument()
 await userEvent.click(screen.getByRole('button',{name:'force install'}))
 expect(prompt).not.toHaveBeenCalled();expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})
