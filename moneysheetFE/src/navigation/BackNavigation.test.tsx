import { mockDialog } from '../test/mockDialog'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { BackNavigation, useRequestExit, useUnsavedChanges } from './BackNavigation'

mockDialog()
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
function Editor() { useUnsavedChanges(true); return <input aria-label="내용" defaultValue="작성 중"/> }
function Exit() { const exit = useRequestExit(); return <button onClick={exit}>종료 요청</button> }
const back = () => act(() => { window.dispatchEvent(new PopStateEvent('popstate')) })
const twice = async () => { back(); await act(async () => back()) }

it('retains every screen on first Back and never invokes screen navigation', () => {
 const home = vi.fn(), move = vi.fn(), close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root={false} busy={false} onHome={home}><Editor/><button aria-label="뒤로가기" onClick={move}>이전</button></BackNavigation>)
 back()
 expect(screen.getByRole('status')).toHaveTextContent('한 번 더 누르면 종료됩니다')
 expect(screen.getByLabelText('내용')).toHaveValue('작성 중')
 expect(home).not.toHaveBeenCalled(); expect(move).not.toHaveBeenCalled(); expect(close).not.toHaveBeenCalled()
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('shares confirmation between a header button and system Back', async () => {
 const move = vi.fn(), close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root={false} busy={false} onHome={move}><button aria-label="뒤로가기" onClick={move}>뒤로</button></BackNavigation>)
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 await act(async () => back())
 expect(close).toHaveBeenCalledOnce(); expect(move).not.toHaveBeenCalled()
})
it('expires confirmation after two seconds', async () => {
 vi.useFakeTimers()
 const close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root busy={false} onHome={vi.fn()}>홈</BackNavigation>)
 back(); act(() => vi.advanceTimersByTime(2000))
 expect(screen.queryByRole('status')).not.toBeInTheDocument()
 back(); expect(close).not.toHaveBeenCalled()
 await act(async () => back()); expect(close).toHaveBeenCalledOnce()
})
it('never traverses authentication history after a refused close', async () => {
 const go = vi.spyOn(history,'go'), close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root busy={false} onHome={vi.fn()}><Editor/></BackNavigation>)
 await twice()
 expect(close).toHaveBeenCalledOnce(); expect(go).not.toHaveBeenCalled()
 expect(screen.getByRole('status')).toHaveTextContent('탭을 닫아 주세요')
 back(); expect(close).toHaveBeenCalledOnce()
 fireEvent.click(screen.getByRole('button',{name:'계속 사용'}))
 expect(screen.getByLabelText('내용')).toHaveValue('작성 중')
 back(); expect(screen.getByRole('status')).toHaveTextContent('한 번 더 누르면 종료됩니다')
})
it('prevents dialog cancellation and uses the same two presses', async () => {
 const cancel = vi.fn(), close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root busy={false} onHome={vi.fn()}><dialog open onCancel={cancel}>동의 화면</dialog></BackNavigation>)
 const event = new Event('cancel',{cancelable:true})
 act(() => { screen.getByRole('dialog').dispatchEvent(event) })
 expect(event.defaultPrevented).toBe(true); expect(cancel).not.toHaveBeenCalled()
 expect(screen.getByRole('dialog')).toBeInTheDocument()
 await act(async () => { screen.getByRole('dialog').dispatchEvent(new Event('cancel',{cancelable:true})) })
 expect(close).toHaveBeenCalledOnce()
})
it('blocks exit during saving and requires a new pair after saving', async () => {
 const close = vi.spyOn(window,'close').mockImplementation(() => {})
 const ui = (busy:boolean) => <BackNavigation root busy={busy} onHome={vi.fn()}><Editor/></BackNavigation>
 const view = render(ui(false)); back(); view.rerender(ui(true)); back()
 expect(close).not.toHaveBeenCalled(); expect(screen.getByRole('status')).toHaveTextContent('처리 중')
 view.rerender(ui(false)); back(); expect(close).not.toHaveBeenCalled()
 await act(async () => back()); expect(close).toHaveBeenCalledOnce()
})
it('keeps unsaved reload protection and ordinary tab navigation confirmation', async () => {
 const move = vi.fn()
 render(<BackNavigation root busy={false} onHome={vi.fn()}><Editor/><nav className="bottom-nav"><button onClick={move}>Monthly</button></nav></BackNavigation>)
 const event = new Event('beforeunload',{cancelable:true}); window.dispatchEvent(event)
 expect(event.defaultPrevented).toBe(true)
 fireEvent.click(screen.getByRole('button',{name:'Monthly'})); expect(move).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'계속 작성'})); expect(move).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'Monthly'}))
 await act(async () => fireEvent.click(screen.getByRole('button',{name:'나가기'})))
 expect(move).toHaveBeenCalledOnce()
})
it('does not gate exit on failed Google signup cleanup', async () => {
 const cleanup = vi.fn().mockRejectedValue(new Error('network')), close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root busy={false} onHome={vi.fn()} beforeExit={cleanup}><Exit/></BackNavigation>)
 fireEvent.click(screen.getByRole('button',{name:'종료 요청'})); expect(cleanup).not.toHaveBeenCalled()
 await act(async () => fireEvent.click(screen.getByRole('button',{name:'종료 요청'})))
 expect(cleanup).toHaveBeenCalledOnce(); expect(close).toHaveBeenCalledOnce()
 expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
it('bounds cleanup wait and deduplicates repeated exit requests', async () => {
 vi.useFakeTimers()
 const cleanup = vi.fn(() => new Promise<boolean>(() => {})), close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root busy={false} onHome={vi.fn()} beforeExit={cleanup}><Exit/></BackNavigation>)
 await twice(); back()
 expect(cleanup).toHaveBeenCalledOnce(); expect(close).not.toHaveBeenCalled()
 await act(async () => vi.advanceTimersByTimeAsync(1500))
 expect(close).toHaveBeenCalledOnce()
})
it('uses native Android signals without adding history and rearms after continuing', async () => {
 const instances:EventTarget[] = []
 class Watcher extends EventTarget { destroy = vi.fn(); constructor() { super(); instances.push(this) } }
 vi.stubGlobal('CloseWatcher',Watcher); vi.stubGlobal('matchMedia',vi.fn(() => ({matches:true})))
 const push = vi.spyOn(history,'pushState'), close = vi.spyOn(window,'close').mockImplementation(() => {})
 render(<BackNavigation root={false} busy={false} onHome={vi.fn()}>Daily</BackNavigation>)
 expect(push).not.toHaveBeenCalled()
 await act(async () => { instances.at(-1)!.dispatchEvent(new Event('close')) })
 expect(screen.getByRole('status')).toHaveTextContent('한 번 더 누르면 종료됩니다')
 await act(async () => { instances.at(-1)!.dispatchEvent(new Event('close')) })
 expect(close).toHaveBeenCalledOnce()
 await act(async () => fireEvent.click(screen.getByRole('button',{name:'계속 사용'})))
 await act(async () => { instances.at(-1)!.dispatchEvent(new Event('close')) })
 expect(screen.getByRole('status')).toHaveTextContent('한 번 더 누르면 종료됩니다')
})
