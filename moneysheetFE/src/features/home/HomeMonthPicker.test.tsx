import { selectChoice } from '../../test/selectChoice'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HomeMonthHeader } from './HomeScreen'
import { currentMonth } from '../../utils/date'

beforeEach(()=>{
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}
})
describe('홈 연월 선택',()=>{
 it('lists years from 2026 and accepts the lower boundary',()=>{
  const changeMonth=vi.fn(),month=currentMonth()
  render(<HomeMonthHeader month={month} changeMonth={changeMonth}/>)
  fireEvent.click(screen.getByRole('button',{name:'연월 선택'}))
  expect(screen.queryByRole('option',{name:'999년'})).not.toBeInTheDocument()
  expect(screen.queryByRole('option',{name:'1년'})).not.toBeInTheDocument()
  selectChoice(screen.getByLabelText('연도'), '2026')
  selectChoice(screen.getByLabelText('월'), '1')
  fireEvent.click(screen.getByRole('button',{name:'이동'}))
  expect(changeMonth).toHaveBeenCalledExactlyOnceWith((2026-Number(month.slice(0,4)))*12+1-Number(month.slice(5)))
 })
 it.each(['2024-01','2025-12'])('rejects an initial year below 2026: %s',month=>{
  const changeMonth=vi.fn()
  render(<HomeMonthHeader month={month} changeMonth={changeMonth}/>)
  fireEvent.click(screen.getByRole('button',{name:'연월 선택'}))
  const move=screen.getByRole('button',{name:'이동'})
  expect(move).toBeDisabled();fireEvent.click(move)
  expect(changeMonth).not.toHaveBeenCalled()
 })
 it('anchors the picker below the title when the app frame is vertically offset',()=>{
  render(<HomeMonthHeader month={currentMonth()} changeMonth={vi.fn()}/>)
  const trigger=screen.getByRole('button',{name:'연월 선택'})
  vi.spyOn(trigger,'getBoundingClientRect').mockReturnValue({bottom:140} as DOMRect)
  fireEvent.click(trigger)
  expect(screen.getByRole('dialog')).toHaveStyle('top: 152px')
 })
 it('applies the selected year and month only after confirmation',()=>{
  const changeMonth=vi.fn(),month=currentMonth()
  render(<HomeMonthHeader month={month} changeMonth={changeMonth}/>)
  fireEvent.click(screen.getByRole('button',{name:'연월 선택'}))
  selectChoice(screen.getByLabelText('연도'), '2026')
  selectChoice(screen.getByLabelText('월'), '2')
  expect(changeMonth).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'이동'}))
  expect(changeMonth).toHaveBeenCalledExactlyOnceWith((2026-Number(month.slice(0,4)))*12+2-Number(month.slice(5)))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 })
 it('keeps the selected date when applying the same month and restores focus on cancel',()=>{
  const changeMonth=vi.fn()
  render(<HomeMonthHeader month={currentMonth()} changeMonth={changeMonth}/>)
  const trigger=screen.getByRole('button',{name:'연월 선택'})
  fireEvent.click(trigger);fireEvent.click(screen.getByRole('button',{name:'이동'}))
  expect(changeMonth).not.toHaveBeenCalled()
  fireEvent.click(trigger);fireEvent.click(screen.getByRole('button',{name:'취소'}))
  expect(trigger).toHaveFocus();expect(changeMonth).not.toHaveBeenCalled()
 })
 it('prevents future months, supports Escape and closes when disabled',()=>{
  const changeMonth=vi.fn(),ui=(disabled:boolean)=><HomeMonthHeader month={currentMonth()} changeMonth={changeMonth} disabled={disabled}/>
  const view=render(ui(false))
  fireEvent.click(screen.getByRole('button',{name:'연월 선택'}))
  const next=Number(currentMonth().slice(5))+1
  fireEvent.click(screen.getByLabelText('월'))
  if(next<=12)expect(screen.getByRole('option',{name:`${next}월`})).toBeDisabled()
  fireEvent.keyDown(screen.getByRole('listbox'),{key:'Escape'})
  fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'})
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'연월 선택'}));view.rerender(ui(true))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button',{name:'연월 선택'})).toBeDisabled();expect(changeMonth).not.toHaveBeenCalled()
 })
})

it('selects 2026 and a month through app dialog options',()=>{
 const changeMonth=vi.fn(),month=currentMonth()
 render(<HomeMonthHeader month={month} changeMonth={changeMonth}/>)
 fireEvent.click(screen.getByRole('button',{name:'연월 선택'}))
 fireEvent.click(screen.getByLabelText('연도'))
 fireEvent.click(screen.getAllByRole('option',{name:'2026년'}).find(e=>e.tagName==='BUTTON')!)
 fireEvent.click(screen.getByLabelText('월'))
 fireEvent.click(screen.getAllByRole('option',{name:'1월'}).find(e=>e.tagName==='BUTTON')!)
 fireEvent.click(screen.getByRole('button',{name:'이동'}))
 expect(changeMonth).toHaveBeenCalledExactlyOnceWith((2026-Number(month.slice(0,4)))*12+1-Number(month.slice(5)))
})
