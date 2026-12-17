import { InlineCreationGroup } from './InlineCreationGroup'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DataProvider } from '../data/DataProvider'
import { createMockDataAccess } from '../data/mock/createMockDataAccess'
import { BackNavigation } from '../navigation/BackNavigation'
import { selectChoice } from '../test/selectChoice'
import CategoryPicker from './CategoryPicker'
import PaymentMethodPicker from './PaymentMethodPicker'

function Pickers() {
 return <InlineCreationGroup><CategoryPicker scope="mainTransaction" direction="expense" value={null} onChange={vi.fn()}/><PaymentMethodPicker value={null} onChange={vi.fn()}/></InlineCreationGroup>
}
it('shows only the last opened creation card and preserves both drafts',async()=>{
 render(<DataProvider implementation={createMockDataAccess()}><Pickers/></DataProvider>)
 const category=screen.getByRole('combobox',{name:/^카테고리/}),payment=screen.getByRole('combobox',{name:'결제수단'})
 await waitFor(()=>{expect(category).toBeEnabled();expect(payment).toBeEnabled()})
 selectChoice(category,'__add__');fireEvent.change(screen.getByLabelText('새 카테고리 이름'),{target:{value:'식사'}})
 selectChoice(payment,'__add__')
 expect(screen.queryByLabelText('새 카테고리 이름')).not.toBeInTheDocument()
 fireEvent.change(screen.getByLabelText('새 결제수단 이름'),{target:{value:'교통카드'}})
 selectChoice(category,'__add__')
 expect(screen.queryByLabelText('새 결제수단 이름')).not.toBeInTheDocument()
 expect(screen.getByLabelText('새 카테고리 이름')).toHaveValue('식사')
 selectChoice(payment,'__add__')
 expect(screen.getByLabelText('새 결제수단 이름')).toHaveValue('교통카드')
 expect(document.querySelectorAll('.category-add')).toHaveLength(1)
})
it('keeps hidden draft input protected by the existing navigation confirmation',async()=>{
 const back=vi.fn()
 render(<BackNavigation root={false} busy={false} onHome={back}><DataProvider implementation={createMockDataAccess()}><Pickers/><button aria-label="뒤로가기" onClick={back}>Back</button></DataProvider></BackNavigation>)
 const category=screen.getByRole('combobox',{name:/^카테고리/}),payment=screen.getByRole('combobox',{name:'결제수단'})
 await waitFor(()=>{expect(category).toBeEnabled();expect(payment).toBeEnabled()})
 selectChoice(category,'__add__');fireEvent.change(screen.getByLabelText('새 카테고리 이름'),{target:{value:'미저장'}})
 selectChoice(payment,'__add__')
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(screen.getByRole('dialog',{name:'작성 중인 내용이 있어요'})).toBeInTheDocument()
 expect(back).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'계속 작성'}))
 selectChoice(category,'__add__')
 expect(screen.getByLabelText('새 카테고리 이름')).toHaveValue('미저장')
})
