import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useHorizontalSwipe } from './useHorizontalSwipe'

function Harness({move,disabled=false}:{move:(offset:-1|1)=>void;disabled?:boolean}){
 const handlers=useHorizontalSwipe({disabled,onSwipe:offset=>move(offset)})
 return <section data-testid="surface" {...handlers}><input aria-label="금액"/><button>입력 버튼</button><button className="day-cell" onClick={()=>move(-1)}>날짜</button></section>
}
function start(target:Element,x=250,y=100){fireEvent.touchStart(target,{touches:[{identifier:1,clientX:x,clientY:y}]})}
function end(target:Element,x=100,y=105){fireEvent.touchEnd(target,{touches:[],changedTouches:[{identifier:1,clientX:x,clientY:y}]})}
it('moves one step on completion and maps left/right to next/previous',()=>{
 const move=vi.fn();render(<Harness move={move}/>);const surface=screen.getByTestId('surface')
 start(surface);fireEvent.touchMove(surface,{touches:[{identifier:1,clientX:180,clientY:103}]});expect(move).not.toHaveBeenCalled()
 end(surface);expect(move).toHaveBeenCalledExactlyOnceWith(1)
 start(surface,100);end(surface,250);expect(move).toHaveBeenLastCalledWith(-1);expect(move).toHaveBeenCalledTimes(2)
})
it('ignores short, vertical, diagonal and cancelled gestures',()=>{
 const move=vi.fn();render(<Harness move={move}/>);const surface=screen.getByTestId('surface')
 start(surface);end(surface,230)
 start(surface);fireEvent.touchMove(surface,{touches:[{identifier:1,clientX:240,clientY:170}]});end(surface,100,180)
 start(surface);end(surface,150,190)
 start(surface);fireEvent.touchCancel(surface);end(surface)
 expect(move).not.toHaveBeenCalled()
})
it('does not hijack form controls, buttons, edge gestures or multiple fingers',()=>{
 const move=vi.fn();render(<Harness move={move}/>);const surface=screen.getByTestId('surface')
 for(const target of [screen.getByRole('textbox'),screen.getByRole('button',{name:'입력 버튼'})]){start(target);end(target)}
 start(surface,10);end(surface,180)
 start(surface);fireEvent.touchMove(surface,{touches:[{identifier:1,clientX:150,clientY:100},{identifier:2,clientX:160,clientY:110}]});end(surface)
 expect(move).not.toHaveBeenCalled()
})
it('allows swiping from calendar dates but suppresses the following touch click',()=>{
 const move=vi.fn();render(<Harness move={move}/>);const date=screen.getByRole('button',{name:'날짜'})
 start(date);end(date);fireEvent.click(date,{detail:1});expect(move).toHaveBeenCalledExactlyOnceWith(1)
})
it('cancels a gesture when saving starts',()=>{
 const move=vi.fn(),view=render(<Harness move={move}/>);const surface=screen.getByTestId('surface')
 start(surface);view.rerender(<Harness move={move} disabled/>);end(surface);expect(move).not.toHaveBeenCalled()
})
