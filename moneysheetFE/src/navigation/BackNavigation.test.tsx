import { mockDialog } from '../test/mockDialog'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { BackNavigation, useRequestExit, useUnsavedChanges } from './BackNavigation'

mockDialog()
function Editor({dirty=true}:{dirty?:boolean}){useUnsavedChanges(dirty);return null}
const back=()=>act(()=>window.dispatchEvent(new PopStateEvent('popstate')))
it('asks before leaving the home screen and cancellation retains the app',()=>{
 render(<BackNavigation root busy={false} onHome={vi.fn()}><div>홈</div></BackNavigation>);back()
 expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'계속 사용'}));expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('uses the current screen back button instead of exiting',()=>{
 const move=vi.fn();render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><button aria-label="뒤로가기" onClick={move}>뒤로</button></BackNavigation>);back();expect(move).toHaveBeenCalledOnce()
})
it('keeps unsaved edits on Android history Back with a single exit prompt',()=>{
 const ua=vi.spyOn(navigator,'userAgent','get').mockReturnValue('Android')
 const home=vi.fn()
 try{
  render(<BackNavigation root={false} busy={false} onHome={home}><Editor/><input defaultValue="draft"/></BackNavigation>)
  back()
  expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toHaveTextContent('저장하지 않은 변경사항')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'계속 사용'}))
  expect(screen.getByRole('textbox')).toHaveValue('draft')
  expect(home).not.toHaveBeenCalled()
 }finally{ua.mockRestore()}
})
it('closes the top dialog first without leaving the screen',()=>{
 const home=vi.fn(),cancel=vi.fn((event:Event)=>event.preventDefault())
 render(<BackNavigation root busy={false} onHome={home}><dialog open ref={node=>{node?.addEventListener('cancel',cancel)}}>선택창</dialog></BackNavigation>);back()
 expect(cancel).toHaveBeenCalledOnce();expect(home).not.toHaveBeenCalled();expect(screen.queryByText('Moneysheet를 정말 나가겠습니까?')).not.toBeInTheDocument()
})
it('preserves edits on cancellation and replays navigation only after confirmation',async()=>{
 const move=vi.fn();render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><Editor/><nav className="bottom-nav"><button onClick={move}>홈</button></nav></BackNavigation>)
 fireEvent.click(screen.getByRole('button',{name:'홈'}));expect(move).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'계속 작성'}));expect(move).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'홈'}));await act(async()=>fireEvent.click(screen.getByRole('button',{name:'나가기'})))
 expect(move).toHaveBeenCalledOnce()
})
it('blocks back navigation during saving and warns about unsaved reloads',()=>{
 const move=vi.fn();render(<BackNavigation root={false} busy onHome={move}><Editor/><button aria-label="뒤로가기" onClick={move}>뒤로</button></BackNavigation>);back();expect(move).not.toHaveBeenCalled()
 const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);expect(event.defaultPrevented).toBe(true)
})
it('removes the reload warning after edits have been saved',()=>{
 const ui=(dirty:boolean)=><BackNavigation root busy={false} onHome={vi.fn()}><Editor dirty={dirty}/></BackNavigation>
 const view=render(ui(true));view.rerender(ui(false))
 const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);expect(event.defaultPrevented).toBe(false)
})
it('does not warn when a setup previous step preserves its inputs',()=>{
 const move=vi.fn();render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><Editor/><main data-back-preserves-input="true"><button aria-label="뒤로가기" onClick={move}>이전</button></main></BackNavigation>)
 back();expect(move).toHaveBeenCalledOnce();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('guards explicitly marked inline category cancellation',async()=>{
 const cancel=vi.fn()
 render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><Editor/><button data-discard-input onClick={cancel}>추가 취소</button></BackNavigation>)
 fireEvent.click(screen.getByRole('button',{name:'추가 취소'}));expect(cancel).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'계속 작성'}));expect(cancel).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'추가 취소'}))
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'나가기'})))
 expect(cancel).toHaveBeenCalledOnce()
})

it('uses native Android close signals without inserting a history guard',async()=>{
 const instances:EventTarget[]=[]
 class Watcher extends EventTarget {destroy=vi.fn();constructor(){super();instances.push(this)}}
 vi.stubGlobal('CloseWatcher',Watcher)
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})))
 const push=vi.spyOn(window.history,'pushState'),close=vi.spyOn(window,'close').mockImplementation(()=>{})
 try{
  render(<BackNavigation root busy={false} onHome={vi.fn()}><div>홈</div></BackNavigation>)
  expect(push).not.toHaveBeenCalled()
  await act(async()=>instances[0].dispatchEvent(new Event('close')))
  expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeInTheDocument()
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'종료'})))
  expect(close).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 }finally{vi.unstubAllGlobals()}
})
it('separates Android native Back from header navigation after cancelling exit',async()=>{
 const instances:EventTarget[]=[]
 class Watcher extends EventTarget {destroy=vi.fn();constructor(){super();instances.push(this)}}
 vi.stubGlobal('CloseWatcher',Watcher);vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})))
 const ua=vi.spyOn(navigator,'userAgent','get').mockReturnValue('Android')
 const move=vi.fn()
 try{
  const view=render(<BackNavigation root busy={false} onHome={vi.fn()}>홈</BackNavigation>)
  await act(async()=>instances[0].dispatchEvent(new Event('close')))
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'계속 사용'})))
  view.rerender(<BackNavigation root={false} busy={false} onHome={vi.fn()}><button aria-label="뒤로가기" onClick={move}>뒤로</button></BackNavigation>)
  await act(async()=>instances.at(-1)!.dispatchEvent(new Event('close')))
  expect(move).not.toHaveBeenCalled()
  expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'계속 사용'}))
  fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
  expect(move).toHaveBeenCalledOnce()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 }finally{ua.mockRestore();vi.unstubAllGlobals()}
})

it('does not trap Back or reopen exit confirmation after a refused native close',async()=>{
 const instances:EventTarget[]=[]
 class Watcher extends EventTarget {destroy=vi.fn();constructor(){super();instances.push(this)}}
 vi.stubGlobal('CloseWatcher',Watcher);vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})))
 vi.spyOn(window,'close').mockImplementation(()=>{})
 try{
  render(<BackNavigation root busy={false} onHome={vi.fn()}>홈</BackNavigation>)
  await act(async()=>instances[0].dispatchEvent(new Event('close')))
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'종료'})))
  back()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await screen.findByText('앱이 닫히지 않았다면 뒤로가기를 한 번 더 눌러 주세요.')).toBeInTheDocument()
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'계속 사용'})))
  await act(async()=>instances.at(-1)!.dispatchEvent(new Event('close')))
  expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeInTheDocument()
 }finally{vi.unstubAllGlobals()}
})

it('restores only a missing legacy history guard when continuing after a refused close',async()=>{
 vi.stubGlobal('CloseWatcher',undefined)
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:false})))
 vi.spyOn(window,'close').mockImplementation(()=>{})
 window.history.replaceState({moneysheetBackGuard:true,moneysheetHadPrevious:false},'')
 const push=vi.spyOn(window.history,'pushState'),home=vi.fn()
 const ui=(busy:boolean)=><BackNavigation root busy={busy} onHome={home}>홈</BackNavigation>
 try{
  const view=render(ui(false));back()
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'종료'})))
  await screen.findByText('브라우저의 탭 닫기 또는 뒤로가기로 나갈 수 있어요.')
  window.history.replaceState({},'');push.mockClear()
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'계속 사용'})))
  expect(push).toHaveBeenCalledOnce()
  expect(window.history.state.moneysheetBackGuard).toBe(true)
  view.rerender(ui(true));back()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  view.rerender(ui(false));back()
  expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeInTheDocument()
 }finally{vi.unstubAllGlobals()}
})

it('runs asynchronous exit cleanup only on confirmation and retains the screen on failure',async()=>{
 const cleanup=vi.fn().mockResolvedValue(false),close=vi.spyOn(window,'close').mockImplementation(()=>{})
 function Exit(){const exit=useRequestExit();return <button onClick={exit}>종료 요청</button>}
 render(<BackNavigation root busy={false} onHome={vi.fn()} beforeExit={cleanup}><Exit/></BackNavigation>)
 fireEvent.click(screen.getByRole('button',{name:'종료 요청'}));expect(cleanup).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'계속 사용'}));expect(cleanup).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'종료 요청'}));fireEvent.click(screen.getByRole('button',{name:'종료'}))
 expect(await screen.findByRole('alert')).toHaveTextContent('Google 가입을 취소하지 못했어요.')
 expect(cleanup).toHaveBeenCalledOnce();expect(close).not.toHaveBeenCalled();expect(screen.getByRole('dialog')).toBeInTheDocument()
})

it('waits for exit cleanup before closing and never repeats it while pending',async()=>{
 let finish!:(value:boolean)=>void
 const cleanup=vi.fn(()=>new Promise<boolean>(resolve=>{finish=resolve}))
 const close=vi.spyOn(window,'close').mockImplementation(()=>{})
 vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})))
 try{
  function Exit(){const exit=useRequestExit();return <button onClick={exit}>종료 요청</button>}
  render(<BackNavigation root busy={false} onHome={vi.fn()} beforeExit={cleanup}><Exit/></BackNavigation>)
  fireEvent.click(screen.getByRole('button',{name:'종료 요청'}));fireEvent.click(screen.getByRole('button',{name:'종료'}))
  expect(cleanup).toHaveBeenCalledOnce();expect(close).not.toHaveBeenCalled();expect(screen.getByRole('button',{name:'종료'})).toBeDisabled()
  await act(async()=>finish(true));expect(close).toHaveBeenCalledOnce()
 }finally{vi.unstubAllGlobals()}
})

it.each(['input','click'])('restores native protection before a new %s after refused close',async eventType=>{
 const ua=vi.spyOn(navigator,'userAgent','get').mockReturnValue('Android')
 const instances:EventTarget[]=[]
 class Watcher extends EventTarget{destroy=vi.fn();constructor(){super();instances.push(this)}}
 vi.stubGlobal('CloseWatcher',Watcher);vi.stubGlobal('matchMedia',vi.fn(()=>({matches:true})))
 vi.spyOn(window,'close').mockImplementation(()=>{})
 try{
  render(<BackNavigation root busy={false} onHome={vi.fn()}><Editor/><input aria-label="draft"/><button>저장</button></BackNavigation>)
  await act(async()=>instances[0].dispatchEvent(new Event('close')))
  await act(async()=>fireEvent.click(screen.getByRole('button',{name:'종료'})))
  if(eventType==='input')fireEvent.input(screen.getByLabelText('draft'),{target:{value:'new'}})
  else fireEvent.click(screen.getByRole('button',{name:'저장'}))
  const unload=new Event('beforeunload',{cancelable:true})
  window.dispatchEvent(unload);expect(unload.defaultPrevented).toBe(true)
  await act(async()=>instances.at(-1)!.dispatchEvent(new Event('close')))
  expect(screen.getByRole('dialog',{name:'Moneysheet를 정말 나가겠습니까?'})).toBeInTheDocument()
 }finally{ua.mockRestore();vi.unstubAllGlobals()}
})

it('handles Android close exceptions without sending the user to a previous login page',async()=>{
 const ua=vi.spyOn(navigator,'userAgent','get').mockReturnValue('Android');const close=vi.spyOn(window,'close').mockImplementation(()=>{throw new Error('blocked')});const go=vi.spyOn(history,'go').mockImplementation(()=>{});
 try{render(<BackNavigation root busy={false} onHome={vi.fn()}><Editor/></BackNavigation>);back();await act(async()=>fireEvent.click(screen.getByRole('button',{name:'종료'})));expect(close).toHaveBeenCalledOnce();expect(go).not.toHaveBeenCalled();expect(screen.getByRole('status')).toHaveTextContent('앱을 닫지 못했어요.');fireEvent.click(screen.getByRole('button',{name:'계속 사용'}));back();expect(screen.getByRole('dialog')).toBeVisible()}finally{ua.mockRestore();close.mockRestore();go.mockRestore()}
})

it('dismisses an open MY menu before following the non-Android header back action',()=>{
 const move=vi.fn(),dismiss=vi.fn()
 render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><button aria-label="뒤로가기" onClick={move}/><div className="my-account-menu" onKeyDown={event=>dismiss(event.key)}/></BackNavigation>)
 back()
 expect(dismiss).toHaveBeenCalledWith('Escape')
 expect(move).not.toHaveBeenCalled()
})
