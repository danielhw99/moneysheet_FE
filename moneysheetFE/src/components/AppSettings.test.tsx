import { BackNavigation, useUnsavedChanges } from '../navigation/BackNavigation'
import { mockDialog } from '../test/mockDialog'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import AppSettings from './AppSettings'

it('opens a disclosure and runs the guide action without leaving the dropdown open', async () => {
 const openGuide=vi.fn()
 render(<AppSettings openGuide={openGuide} />)
 const button=screen.getByRole('button',{name:'앱 설정'})
 await userEvent.click(button)
 expect(button).toHaveAttribute('aria-expanded','true')
 expect(screen.getByRole('button',{name:/카테고리 관리/})).toBeDisabled()
 await userEvent.click(screen.getByRole('button',{name:'사용 가이드'}))
 expect(openGuide).toHaveBeenCalledTimes(1)
 expect(button).toHaveFocus()
 expect(screen.queryByRole('navigation',{name:'앱 설정 항목'})).not.toBeInTheDocument()
})
it('closes on outside click, Escape, and keyboard focus leaving the dropdown', async () => {
 render(<><AppSettings openGuide={()=>{}} /><button>외부 버튼</button></>)
 const trigger=screen.getByRole('button',{name:'앱 설정'})
 await userEvent.click(trigger)
 await userEvent.click(screen.getByRole('button',{name:'외부 버튼'}))
 expect(trigger).toHaveAttribute('aria-expanded','false')
 await userEvent.click(trigger)
 await userEvent.tab()
 expect(screen.getByRole('button',{name:'사용 가이드'})).toHaveFocus()
 await userEvent.keyboard('{Escape}')
 expect(trigger).toHaveAttribute('aria-expanded','false')
 expect(trigger).toHaveFocus()
 await userEvent.click(trigger)
 await userEvent.tab(); await userEvent.tab()
 expect(screen.getByRole('button',{name:'외부 버튼'})).toHaveFocus()
 expect(trigger).toHaveAttribute('aria-expanded','false')
})
it('cannot open during a pending save', () => {
 render(<AppSettings openGuide={()=>{}} disabled />)
 fireEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
})
it('opens category management and blocks it if saving starts while the menu is open', async () => {
 const openCategories=vi.fn()
 const view=render(<AppSettings openGuide={()=>{}} openCategories={openCategories} />)
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 view.rerender(<AppSettings openGuide={()=>{}} openCategories={openCategories} disabled />)
 fireEvent.click(screen.getByRole('button',{name:'카테고리 관리'}))
 expect(openCategories).not.toHaveBeenCalled()
 view.rerender(<AppSettings openGuide={()=>{}} openCategories={openCategories} />)
 await userEvent.click(screen.getByRole('button',{name:'카테고리 관리'}))
 expect(openCategories).toHaveBeenCalledTimes(1)
 expect(screen.queryByRole('navigation',{name:'앱 설정 항목'})).not.toBeInTheDocument()
})
it('blocks guide activation when saving starts after the menu was opened', async () => {
 const openGuide=vi.fn()
 const view=render(<AppSettings openGuide={openGuide} />)
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 view.rerender(<AppSettings openGuide={openGuide} disabled />)
 const guide=screen.getByRole('button',{name:'사용 가이드'})
 expect(guide).toBeDisabled()
 fireEvent.click(guide)
 expect(openGuide).not.toHaveBeenCalled()
 view.rerender(<AppSettings openGuide={openGuide} />)
 await userEvent.click(screen.getByRole('button',{name:'사용 가이드'}))
 expect(openGuide).toHaveBeenCalledTimes(1)
})

it('opens fixed budget settings and prevents activation while pending', async () => {
 const openFixed=vi.fn(), props={openGuide:vi.fn(),openFixed}
 const view=render(<AppSettings {...props}/>)
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 view.rerender(<AppSettings {...props} disabled/>)
 fireEvent.click(screen.getByRole('button',{name:'고정비 설정'}))
 expect(openFixed).not.toHaveBeenCalled()
 view.rerender(<AppSettings {...props}/>)
 await userEvent.click(screen.getByRole('button',{name:'고정비 설정'}))
 expect(openFixed).toHaveBeenCalledTimes(1)
 expect(screen.queryByRole('navigation',{name:'앱 설정 항목'})).not.toBeInTheDocument()
})

it('opens payment method management and prevents activation while pending', async () => {
 const openPaymentMethods=vi.fn(), props={openGuide:vi.fn(),openPaymentMethods}
 const view=render(<AppSettings {...props}/>)
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 view.rerender(<AppSettings {...props} disabled/>)
 fireEvent.click(screen.getByRole('button',{name:'결제수단 관리'}))
 expect(openPaymentMethods).not.toHaveBeenCalled()
 view.rerender(<AppSettings {...props}/>)
 await userEvent.click(screen.getByRole('button',{name:'결제수단 관리'}))
 expect(openPaymentMethods).toHaveBeenCalledTimes(1)
 expect(screen.queryByRole('navigation',{name:'앱 설정 항목'})).not.toBeInTheDocument()
})

mockDialog()
it.each([false, true])('confirms fixed-budget navigation with unsaved edits (sidebar=%s)', async inSidebar => {
 const openFixed=vi.fn()
 function Dirty() { useUnsavedChanges(true); return <input aria-label="작성 중 입력" defaultValue="보존"/> }
 render(<BackNavigation root={false} busy={false} onHome={vi.fn()}><Dirty/><AppSettings inSidebar={inSidebar} openGuide={vi.fn()} openFixed={openFixed}/></BackNavigation>)
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 await userEvent.click(screen.getByRole('button',{name:'고정비 설정'}))
 expect(openFixed).not.toHaveBeenCalled()
 await userEvent.click(screen.getByRole('button',{name:'계속 작성'}))
 expect(screen.getByLabelText('작성 중 입력')).toHaveValue('보존')
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 await userEvent.click(screen.getByRole('button',{name:'고정비 설정'}))
 await userEvent.click(screen.getByRole('button',{name:'나가기'}))
 expect(openFixed).toHaveBeenCalledTimes(1)
})

it('confirms unsaved payment-method navigation even after the menu is removed', async () => {
 const openPaymentMethods=vi.fn()
 function Dirty() { useUnsavedChanges(true); return <input aria-label="작성 중 입력" defaultValue="보존"/> }
 const tree=(show:boolean)=><BackNavigation root={false} busy={false} onHome={vi.fn()}><Dirty/>{show&&<AppSettings openGuide={vi.fn()} openPaymentMethods={openPaymentMethods}/>}</BackNavigation>
 const view=render(tree(true))
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 await userEvent.click(screen.getByRole('button',{name:'결제수단 관리'}))
 expect(openPaymentMethods).not.toHaveBeenCalled()
 await userEvent.click(screen.getByRole('button',{name:'계속 작성'}))
 expect(screen.getByLabelText('작성 중 입력')).toHaveValue('보존')
 await userEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 await userEvent.click(screen.getByRole('button',{name:'결제수단 관리'}))
 view.rerender(tree(false))
 await userEvent.click(screen.getByRole('button',{name:'나가기'}))
 expect(openPaymentMethods).toHaveBeenCalledTimes(1)
})
