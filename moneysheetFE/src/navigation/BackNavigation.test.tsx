import { mockDialog } from '../test/mockDialog'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { BackNavigation, useUnsavedChanges } from './BackNavigation'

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
