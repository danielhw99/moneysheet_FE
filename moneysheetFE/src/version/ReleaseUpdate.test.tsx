import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AppVersionProvider, useAppVersion } from './AppVersionProvider'
import AppVersionInfo from './AppVersionInfo'
import { currentBuildId, currentVersion, loadLatestRelease } from './version'
import { mockDialog } from '../test/mockDialog'
mockDialog()
beforeEach(()=>sessionStorage.clear())
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()})
function State(){const s=useAppVersion();return <span>{s.latestBuildId}</span>}

it('keeps update progress visible long enough to read before document navigation',async()=>{
 vi.useFakeTimers()
 const reload=vi.fn()
 render(<AppVersionProvider load={async()=>({version:currentVersion,buildId:'f'.repeat(64)})} reload={reload}><AppVersionInfo/></AppVersionProvider>)
 await act(async()=>{})
 fireEvent.click(screen.getByRole('button',{name:'새로고침'}))
 await act(()=>vi.advanceTimersByTimeAsync(1000))
 expect(reload).not.toHaveBeenCalled()
 expect(screen.getByRole('dialog',{name:'업데이트 중입니다'})).toBeInTheDocument()
 await act(()=>vi.advanceTimersByTimeAsync(200))
 expect(reload).toHaveBeenCalledOnce()
})

it('detects a new build with the same release version',async()=>{
 render(<AppVersionProvider load={async()=>({version:currentVersion,buildId:'a'.repeat(64)})}><AppVersionInfo/><State/></AppVersionProvider>)
 expect(await screen.findByRole('button',{name:'새로고침'})).toBeEnabled()
 expect(screen.getByText('a'.repeat(64))).toBeInTheDocument()
})
it('shows update progress before reloading and records the expected build',async()=>{
 const reload=vi.fn()
 render(<AppVersionProvider load={async()=>({version:currentVersion,buildId:'b'.repeat(64)})} reload={reload}><AppVersionInfo/></AppVersionProvider>)
 fireEvent.click(await screen.findByRole('button',{name:'새로고침'}))
 expect(screen.getByRole('dialog',{name:'업데이트 중입니다'})).toBeInTheDocument()
 expect(JSON.parse(sessionStorage.getItem('moneysheet.pendingUpdate')!).buildId).toBe('b'.repeat(64))
 await waitFor(()=>expect(reload).toHaveBeenCalledOnce(),{timeout:2500})
})
it('confirms completion only when the loaded build matches the requested build',async()=>{
 sessionStorage.setItem('moneysheet.pendingUpdate',JSON.stringify({version:currentVersion,buildId:currentBuildId,startedAt:Date.now()}))
 render(<AppVersionProvider load={async()=>currentVersion}><AppVersionInfo/></AppVersionProvider>)
 expect(await screen.findByRole('alertdialog',{name:'업데이트 완료'})).toBeInTheDocument()
 expect(sessionStorage.getItem('moneysheet.pendingUpdate')).toBeNull()
})
it('does not claim success when reload returned the old bundle',async()=>{
 sessionStorage.setItem('moneysheet.pendingUpdate',JSON.stringify({version:currentVersion,buildId:'c'.repeat(64),startedAt:Date.now()}))
 render(<AppVersionProvider load={async()=>({version:currentVersion,buildId:'c'.repeat(64)})}><AppVersionInfo/></AppVersionProvider>)
 expect(await screen.findByRole('alertdialog',{name:'업데이트를 완료하지 못했어요'})).toBeInTheDocument()
 expect(screen.queryByText('업데이트 완료')).not.toBeInTheDocument()
})
it('rechecks on foreground return and coalesces focus/visibility signals',async()=>{
 const load=vi.fn().mockResolvedValue(currentVersion)
 render(<AppVersionProvider load={load}><AppVersionInfo/></AppVersionProvider>)
 await screen.findByText('최신 버전입니다.')
 vi.spyOn(Date,'now').mockReturnValue(Date.now()+31000)
 fireEvent.focus(window);fireEvent(document,new Event('visibilitychange'))
 await waitFor(()=>expect(load).toHaveBeenCalledTimes(2))
})
it('preserves and validates deployment metadata from version.json',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({version:currentVersion,buildId:'d'.repeat(64)}))))
 expect(await loadLatestRelease(new AbortController().signal)).toEqual({version:currentVersion,buildId:'d'.repeat(64)})
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({version:currentVersion,buildId:'bad value'}))))
 await expect(loadLatestRelease(new AbortController().signal)).rejects.toThrow()
})

it('retains the target after the 15-second screen timeout for a delayed reload',async()=>{
 vi.useFakeTimers()
 render(<AppVersionProvider load={async()=>({version:currentVersion,buildId:'e'.repeat(64)})} reload={()=>{}}><AppVersionInfo/></AppVersionProvider>)
 await act(async()=>{})
 fireEvent.click(screen.getByRole('button',{name:'새로고침'}))
 await act(()=>vi.advanceTimersByTimeAsync(15000))
 expect(screen.getByRole('alertdialog',{name:'업데이트를 완료하지 못했어요'})).toBeInTheDocument()
 expect(JSON.parse(sessionStorage.getItem('moneysheet.pendingUpdate')!).buildId).toBe('e'.repeat(64))
})
