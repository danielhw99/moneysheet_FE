
import {render,screen,fireEvent,waitFor} from '@testing-library/react'
import {it,expect,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import {DataProvider} from '../../data/DataProvider'
import {createMockDataAccess} from '../../data/mock/createMockDataAccess'
import RecordForm from './RecordForm'
mockDialog()
it.each(['transactions','memos'] as const)('%s requires confirmation, preserves cancellation and retries failure',async kind=>{
 const remove=vi.fn().mockRejectedValueOnce(new Error('삭제 실패')).mockResolvedValueOnce(undefined)
 render(<DataProvider implementation={createMockDataAccess()}><RecordForm kind={kind} item={{id:'1',date:'2026-12-17',time:'12:00',title:'기존 기록',amount:1000,direction:'expense',categoryId:null,completedOn:null}} initialDate="2026-12-17" budget={null} refreshing={false} onSave={vi.fn()} onDelete={remove} onCancel={vi.fn()}/></DataProvider>)
 fireEvent.click(screen.getByRole('button',{name:'삭제'}))
 expect(remove).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('dialog').querySelector('button')!)
 expect(remove).not.toHaveBeenCalled()
 expect(screen.getByLabelText('내용')).toHaveValue('기존 기록')
 fireEvent.click(screen.getByRole('button',{name:'삭제'}))
 const dialog=screen.getByRole('dialog',{name:'정말로 삭제하시겠습니까?'})
 fireEvent.click(dialog.querySelector('[data-feedback-confirm]')!)
 await waitFor(()=>expect(dialog).toHaveTextContent('삭제 실패'))
 expect(remove).toHaveBeenCalledTimes(1)
 expect(screen.queryByRole('status')).not.toBeInTheDocument()
 fireEvent.click(dialog.querySelector('[data-feedback-confirm]')!)
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
 expect(remove).toHaveBeenCalledTimes(2)
 expect(screen.getByRole('status')).toHaveTextContent('삭제 되었습니다')
})
