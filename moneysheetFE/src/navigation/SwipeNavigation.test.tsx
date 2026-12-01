import { mockDialog } from '../test/mockDialog'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import Home from '../features/home/HomeScreen'
import Daily from '../features/daily/DailyScreen'
import { DataProvider } from '../data/DataProvider'
import { createMockDataAccess } from '../data/mock/createMockDataAccess'
import { BackNavigation } from './BackNavigation'
import { currentMonth, daysInMonth } from '../utils/date'

mockDialog()
beforeEach(()=>{vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-11-17T12:00:00+09:00'))})
afterEach(()=>vi.useRealTimers())
function swipe(target:Element,left=true){
 fireEvent.touchStart(target,{touches:[{identifier:1,clientX:left?250:100,clientY:200}]})
 fireEvent.touchEnd(target,{touches:[],changedTouches:[{identifier:1,clientX:left?100:250,clientY:205}]})
}
it('uses month arrows and cannot swipe into a future month',async()=>{
 const month=currentMonth(),move=vi.fn()
 render(<DataProvider implementation={createMockDataAccess()}><Home month={month} selectedDate={month+'-01'} selectDate={vi.fn()} changeMonth={move} go={vi.fn()}/></DataProvider>)
 await waitFor(()=>expect(screen.queryByRole('status')).not.toBeInTheDocument())
 const surface=document.querySelector('.home-calendar-content')!
 swipe(surface);expect(move).not.toHaveBeenCalled()
 swipe(surface,false);expect(move).toHaveBeenCalledExactlyOnceWith(-1)
})
it('uses day arrows across a month boundary and blocks the next future month',async()=>{
 const month=currentMonth(),move=vi.fn(),api=createMockDataAccess()
 const ui=(date:string)=><DataProvider implementation={api}><Daily date={date} go={vi.fn()} changeDate={move}/></DataProvider>
 const view=render(ui(month+'-01'))
 swipe(document.querySelector('.daily-content')!,false)
 const d=new Date(month+'-01T12:00:00');d.setDate(0)
 expect(move).toHaveBeenCalledExactlyOnceWith(d.toLocaleDateString('sv-SE'))
 move.mockClear();view.rerender(ui(month+'-'+daysInMonth(month)))
 swipe(document.querySelector('.daily-content')!);expect(move).not.toHaveBeenCalled()
})
it('preserves an unsaved actual balance until swipe navigation is confirmed',async()=>{
 const date=currentMonth()+'-02',api=createMockDataAccess(),move=vi.fn()
 await api.saveBalanceCheck(date,{actualBalance:100,locked:false})
 render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><DataProvider implementation={api}><Daily date={date} go={vi.fn()} changeDate={move}/></DataProvider></BackNavigation>)
 const field=await screen.findByLabelText('체크카드 계좌 잔액');await waitFor(()=>expect(field).toBeEnabled())
 fireEvent.change(field,{target:{value:'1200'}})
 swipe(document.querySelector('.daily-content')!);expect(move).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'계속 작성'}));expect(field).toHaveValue('1,200')
 swipe(document.querySelector('.daily-content')!)
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'나가기'})))
 expect(move).toHaveBeenCalledExactlyOnceWith(currentMonth()+'-03')
})
