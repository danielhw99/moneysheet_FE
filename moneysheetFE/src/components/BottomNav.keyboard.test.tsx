import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import BottomNav from './BottomNav'

let viewport: EventTarget
beforeEach(() => {
 viewport = new EventTarget()
 Object.defineProperty(viewport, 'height', { value: 800, writable: true })
 vi.stubGlobal('visualViewport', viewport)
 vi.stubGlobal('innerHeight', 800)
 vi.stubGlobal('innerWidth', 390)
})
afterEach(() => vi.unstubAllGlobals())
function resize(height: number, layout = false) {
 act(() => {
  Object.assign(viewport, { height })
  if (layout) vi.stubGlobal('innerHeight', height)
  viewport.dispatchEvent(new Event('resize'))
  window.dispatchEvent(new Event('resize'))
 })
}
function setup() {
 const go=vi.fn()
 render(<><input aria-label="금액" inputMode="numeric"/><textarea aria-label="메모"/><input aria-label="날짜" type="date"/><BottomNav screen="daily" go={go}/></>)
 return { nav:screen.getByRole('navigation'), input:screen.getByRole('textbox',{name:'금액'}), go }
}
it.each([false,true])('hides during keyboard shrink and restores the same navigation (layout=%s)',layout=>{
 const {nav,input,go}=setup()
 act(()=>input.focus())
 resize(480,layout)
 expect(nav).not.toBeVisible()
 resize(800,layout)
 expect(screen.getByRole('navigation')).toBe(nav)
 expect(screen.getByRole('button',{name:'Daily'})).toHaveAttribute('aria-current','page')
 fireEvent.click(screen.getByRole('button',{name:'MY'}))
 expect(go).toHaveBeenCalledWith('my',true)
})
it.each([false,true])('keeps navigation hidden through partial keyboard closing (layout=%s)',layout=>{
 const {nav,input}=setup()
 act(()=>input.focus());resize(480,layout)
 act(()=>input.blur())
 expect(nav).not.toBeVisible()
 resize(660,layout)
 expect(nav).not.toBeVisible()
 resize(800,layout)
 expect(nav).toBeVisible()
})
it('ignores address bar resizing, hardware keyboard focus, and non-editable controls',()=>{
 const {nav,input}=setup()
 act(()=>input.focus())
 expect(nav).toBeVisible()
 resize(740)
 expect(nav).toBeVisible()
 act(()=>screen.getByLabelText('날짜').focus());resize(480)
 expect(nav).toBeVisible()
})
it('supports textareas and window resize without VisualViewport',()=>{
 vi.stubGlobal('visualViewport',undefined)
 const {nav}=setup()
 act(()=>screen.getByRole('textbox',{name:'메모'}).focus())
 resize(450,true);expect(nav).not.toBeVisible()
 resize(800,true);expect(nav).toBeVisible()
})
it('rebaselines after orientation changes and removes listeners on unmount',()=>{
 const remove=vi.spyOn(viewport,'removeEventListener')
 const view=render(<><input aria-label="메모"/><BottomNav screen="home" go={vi.fn()}/></>)
 act(()=>screen.getByRole('textbox').focus());resize(480)
 act(()=>{vi.stubGlobal('innerWidth',800);vi.stubGlobal('innerHeight',390)})
 resize(390)
 act(()=>screen.getByRole('textbox').blur());resize(390)
 expect(screen.getByRole('navigation')).toBeVisible()
 view.unmount()
 expect(remove).toHaveBeenCalledWith('resize',expect.any(Function))
})
