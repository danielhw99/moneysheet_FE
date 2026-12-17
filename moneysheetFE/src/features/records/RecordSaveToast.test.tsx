import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useState } from 'react'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import type { ListKind, MoneyRecord } from '../../data/models'
import RecordForm from './RecordForm'

const kinds:ListKind[] = ['transactions','memos','fixed-pay','extra','income']
const budget = {month:'2026-12',livingBudgetStartDate:'2026-12-01',items:[{id:'51',name:'통신비',categoryId:null,amount:50000,paid:0,remaining:50000,complete:false}],fixedTotal:50000,livingBudget:{paymentMode:'monthStart' as const,weekday:11000,saturday:11000,sunday:11000},livingBudgetSummary:{total:341000,installments:[341000,0,0] as [number,number,number]}}
function Form({kind,save,closeOnSave=false}:{kind:ListKind;save:()=>Promise<void>;closeOnSave?:boolean}) {
 const [open,setOpen]=useState(true)
 const row:MoneyRecord={id:'1',date:'2026-12-17',time:'12:00',title:'점심',amount:1000,direction:kind==='income'?'income':'expense',categoryId:null,paymentMethodId:'1',completedOn:null,budgetItemId:'51'}
 return <DataProvider implementation={createMockDataAccess()}>{open?<RecordForm kind={kind} item={row} initialDate={row.date} budget={budget} refreshing={false} onSave={async()=>{await save();if(closeOnSave)setOpen(false)}} onDelete={vi.fn()} onCancel={vi.fn()}/>:<p>저장 후 목록</p>}</DataProvider>
}
it.each(kinds)('%s reports success only after the response, including after the editor closes',async kind=>{
 let complete!:()=>void
 const save=vi.fn(()=>new Promise<void>(resolve=>{complete=resolve}))
 render(<Form kind={kind} save={save} closeOnSave/>)
 fireEvent.click(screen.getByRole('button',{name:'저장'}))
 expect(save).toHaveBeenCalledOnce();expect(screen.queryByText('저장을 성공했습니다')).not.toBeInTheDocument()
 await act(async()=>complete())
 expect(screen.getByText('저장 후 목록')).toBeInTheDocument()
 expect(screen.getByRole('status')).toHaveTextContent('저장을 성공했습니다')
})
it.each(kinds)('%s reports failure while preserving the input and specific error',async kind=>{
 const save=vi.fn().mockRejectedValue(new Error('시험용 저장 오류'))
 render(<Form kind={kind} save={save}/>)
 fireEvent.click(screen.getByRole('button',{name:'저장'}))
 expect(await screen.findByRole('status')).toHaveTextContent('저장을 실패했습니다')
 expect(screen.getByRole('alert')).toHaveTextContent('시험용 저장 오류')
 expect(screen.getByRole('button',{name:'저장'})).toBeEnabled()
})
