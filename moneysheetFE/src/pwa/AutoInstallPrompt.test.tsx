import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { InstallPromptProvider, useInstallPrompt } from './AutoInstallPrompt'
afterEach(()=>vi.unstubAllGlobals())
it('does not display custom installation dialogs or automatically invoke a captured prompt',()=>{
 const prompt=vi.fn().mockResolvedValue({outcome:'accepted'})
 const view=render(<InstallPromptProvider><p>app</p></InstallPromptProvider>)
 const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt});act(()=>window.dispatchEvent(event))
 expect(event.defaultPrevented).toBe(true);expect(prompt).not.toHaveBeenCalled()
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
 view.unmount()
})
it('recognizes standalone installations without an install prompt',()=>{
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})))
 function Probe(){const state=useInstallPrompt();return <p>{state?.installed?'installed':'browser'}</p>}
 render(<InstallPromptProvider><Probe/></InstallPromptProvider>)
 expect(screen.getByText('installed')).toBeInTheDocument()
})
