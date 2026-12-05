import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import AppSelect from './AppSelect'

it('opens an app list, selects a value and restores focus', () => {
 HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')}
 HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}
 const change=vi.fn()
 render(<AppSelect aria-label="선택" value="a" onValueChange={change}><option value="a">식비</option><option value="b">교통</option><option value="c" disabled>선택 불가</option></AppSelect>)
 const trigger=screen.getByRole('combobox')
 fireEvent.pointerDown(trigger)
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 fireEvent.pointerUp(trigger)
 fireEvent.click(trigger)
 const dialog=screen.getByRole('dialog')
 expect(within(dialog).getByRole('option',{name:'선택 불가'})).toBeDisabled()
 fireEvent.click(within(dialog).getByRole('option',{name:'교통'}))
 expect(change).toHaveBeenCalledExactlyOnceWith('b')
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(trigger).toHaveFocus()
})
it('blocks disabled controls and cancels keyboard selection without changes',()=>{
 const change=vi.fn(),view=render(<AppSelect aria-label="선택" value="a" disabled onValueChange={change}><option value="a">식비</option></AppSelect>)
 fireEvent.pointerDown(screen.getByRole('combobox'));expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 view.rerender(<AppSelect aria-label="선택" value="a" onValueChange={change}><option value="a">식비</option></AppSelect>)
 fireEvent.keyDown(screen.getByRole('combobox'),{key:'ArrowDown'})
 fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'})
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(change).not.toHaveBeenCalled()
})

it('cancels backdrop activation so a wrapping label does not reopen the picker',()=>{
 render(<label><AppSelect aria-label="Choice" value="a" onValueChange={vi.fn()}><option value="a">A</option></AppSelect></label>)
 fireEvent.click(screen.getByRole('combobox'))
 const accepted=fireEvent.click(screen.getByRole('dialog'),{clientX:-10,clientY:-10})
 expect(accepted).toBe(false);expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('uses a button trigger and mounts choices outside the wrapping label', () => {
 render(<label>Category<AppSelect aria-label="Choice" value="a" onValueChange={vi.fn()}><option value="a">A</option><option value="b">B</option></AppSelect></label>)
 const trigger=screen.getByRole('combobox')
 expect(trigger.tagName).toBe('BUTTON')
 fireEvent.click(trigger)
 const dialog=screen.getByRole('dialog')
 expect(dialog.closest('label')).toBeNull()
 fireEvent.click(within(dialog).getByRole('option',{name:'B'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(trigger).toHaveFocus()
})

it('honors a fieldset lock applied while choices are open and allows selection after unlock', () => {
 const change=vi.fn()
 const ui=(locked:boolean)=><fieldset disabled={locked}><AppSelect aria-label="Choice" value="a" onValueChange={change}><option value="a">A</option><option value="b">B</option></AppSelect></fieldset>
 const view=render(ui(false))
 const trigger=screen.getByRole('combobox')
 fireEvent.click(trigger)
 view.rerender(ui(true))
 expect(trigger).toBeDisabled()
 fireEvent.click(screen.getByRole('option',{name:'B'}))
 expect(change).not.toHaveBeenCalled()
 const focus=vi.spyOn(trigger,'focus')
 fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'})
 expect(focus).not.toHaveBeenCalled()
 fireEvent.keyDown(trigger,{key:'ArrowDown'})
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 view.rerender(ui(false))
 fireEvent.click(trigger)
 fireEvent.click(screen.getByRole('option',{name:'B'}))
 expect(change).toHaveBeenCalledExactlyOnceWith('b')
 expect(trigger).toHaveFocus()
})
