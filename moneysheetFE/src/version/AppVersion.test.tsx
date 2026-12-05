import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AppVersionProvider } from './AppVersionProvider'
import AppVersionInfo from './AppVersionInfo'
import AppUpdateNotice from './AppUpdateNotice'
import { currentVersion } from './version'
import { BackNavigation, useUnsavedChanges } from '../navigation/BackNavigation'
import { mockDialog } from '../test/mockDialog'
mockDialog()
beforeEach(()=>sessionStorage.clear())
afterEach(()=>vi.useRealTimers())
const newest='999.0.0'
function Dirty(){useUnsavedChanges(true);return <input aria-label="작성 중 입력" defaultValue="유지"/>}
it('shares one lookup and shows loading then up-to-date versions',async()=>{
 let finish!:(value:string)=>void
 const load=vi.fn(()=>new Promise<string>(resolve=>{finish=resolve}))
 render(<AppVersionProvider load={load}><AppVersionInfo/><AppVersionInfo/></AppVersionProvider>)
 expect(screen.getAllByText('최신 버전 확인 중…')).toHaveLength(2)
 await waitFor(()=>expect(load).toHaveBeenCalledTimes(1))
 await act(async()=>finish(currentVersion))
 expect(screen.getAllByText('최신 버전입니다.')).toHaveLength(2)
 expect(screen.getAllByText(currentVersion)).toHaveLength(4)
 expect(load).toHaveBeenCalledTimes(1)
})
it('keeps the app usable on failure, retries, and never recommends downgrading',async()=>{
 const load=vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('0.0.1')
 render(<AppVersionProvider load={load}><AppVersionInfo/><input aria-label="앱 입력"/></AppVersionProvider>)
 expect(await screen.findByText('버전 정보를 확인하지 못했어요.')).toBeInTheDocument()
 fireEvent.change(screen.getByLabelText('앱 입력'),{target:{value:'보존'}})
 fireEvent.click(screen.getByRole('button',{name:'버전 다시 확인'}))
 expect(await screen.findByText('배포 버전이 현재 버전보다 낮아요.')).toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'새로고침'})).not.toBeInTheDocument()
 expect(screen.getByLabelText('앱 입력')).toHaveValue('보존')
})
it('dismisses startup notice but keeps the update action in settings',async()=>{
 const reload=vi.fn(),load=vi.fn().mockResolvedValue(newest)
 render(<AppVersionProvider load={load} reload={reload}><AppVersionInfo/><AppUpdateNotice/></AppVersionProvider>)
 expect(await screen.findByRole('dialog',{name:'새 버전이 있어요'},{timeout:3000})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'나중에'}))
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
 expect(reload).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'새로고침'}))
 await waitFor(()=>expect(reload).toHaveBeenCalledOnce(),{timeout:2500})
})
it('uses the shared dirty confirmation and blocks reload while saving',async()=>{
 const reload=vi.fn(),load=vi.fn().mockResolvedValue(newest)
 const view=render(<AppVersionProvider load={load} reload={reload}><BackNavigation root={false} busy={false} onHome={()=>{}}><Dirty/><AppVersionInfo/></BackNavigation></AppVersionProvider>)
 fireEvent.click(await screen.findByRole('button',{name:'새로고침'}))
 expect(await screen.findByRole('dialog',{name:'작성 중인 내용이 있어요'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'계속 작성'}))
 expect(reload).not.toHaveBeenCalled()
 expect(screen.getByLabelText('작성 중 입력')).toHaveValue('유지')
 fireEvent.click(screen.getByRole('button',{name:'새로고침'}))
 view.rerender(<AppVersionProvider load={load} reload={reload}><BackNavigation root={false} busy={true} onHome={()=>{}}><Dirty/><AppVersionInfo busy/></BackNavigation></AppVersionProvider>)
 expect(screen.getByRole('button',{name:'새로고침'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'나가기'})).toBeDisabled()
 view.rerender(<AppVersionProvider load={load} reload={reload}><BackNavigation root={false} busy={false} onHome={()=>{}}><Dirty/><AppVersionInfo/></BackNavigation></AppVersionProvider>)
 fireEvent.click(screen.getByRole('button',{name:'나가기'}))
 await waitFor(()=>expect(reload).toHaveBeenCalledOnce(),{timeout:2500})
})
it('defers startup notice until an existing dialog closes',async()=>{
 const load=vi.fn().mockResolvedValue(newest)
 const other=document.createElement('dialog');other.open=true;document.body.append(other)
 render(<AppVersionProvider load={load}><AppUpdateNotice/></AppVersionProvider>)
 await new Promise(resolve=>setTimeout(resolve,650))
 expect(screen.queryByRole('dialog',{name:'새 버전이 있어요'})).not.toBeInTheDocument()
 other.remove()
 expect(await screen.findByRole('dialog',{name:'새 버전이 있어요'},{timeout:3000})).toBeInTheDocument()
})
it('times out a hanging lookup, allows retry, and ignores the old response',async()=>{
 vi.useFakeTimers()
 let stale!:(value:string)=>void
 const load=vi.fn().mockImplementationOnce(()=>new Promise<string>(resolve=>{stale=resolve})).mockResolvedValue(currentVersion)
 render(<AppVersionProvider load={load}><AppVersionInfo/></AppVersionProvider>)
 await act(()=>vi.advanceTimersByTimeAsync(8000))
 expect(screen.getByText('버전 정보를 확인하지 못했어요.')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'버전 다시 확인'}))
 await act(async()=>{})
 expect(screen.getByText('최신 버전입니다.')).toBeInTheDocument()
 await act(async()=>stale(newest))
 expect(screen.getByText('최신 버전입니다.')).toBeInTheDocument()
})
