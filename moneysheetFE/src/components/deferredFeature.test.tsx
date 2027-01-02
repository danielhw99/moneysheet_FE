import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import { mockDialog } from '../test/mockDialog'
import { deferredFeature } from './deferredFeature'
import { BackNavigation } from '../navigation/BackNavigation'

mockDialog()
it('reuses a successful lazy instance on remount without showing loading again', async () => {
 const load=vi.fn().mockResolvedValue({default:()=> <p>캐시된 화면</p>})
 const Feature=deferredFeature(load,'설정')
 const view=render(<Feature featureProps={{}} onCancel={vi.fn()}/>)
 await screen.findByText('캐시된 화면')
 view.unmount()
 render(<Feature featureProps={{}} onCancel={vi.fn()}/>)
 expect(screen.getByText('캐시된 화면')).toBeVisible()
 expect(screen.queryByRole('status')).not.toBeInTheDocument()
 expect(load).toHaveBeenCalledTimes(1)
})

it('replaces a rejected load for a later visit and caches the recovered screen', async () => {
 const consoleError=vi.spyOn(console,'error').mockImplementation(()=>{})
 try {
  const load=vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValue({default:()=> <p>복구된 화면</p>})
  const Feature=deferredFeature(load,'설정')
  const first=render(<Feature featureProps={{}} onCancel={vi.fn()}/>)
  await screen.findByRole('alert')
  first.unmount()
  const second=render(<Feature featureProps={{}} onCancel={vi.fn()}/>)
  await screen.findByText('복구된 화면')
  expect(load).toHaveBeenCalledTimes(2)
  second.unmount()
  render(<Feature featureProps={{}} onCancel={vi.fn()}/>)
  expect(screen.getByText('복구된 화면')).toBeVisible()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(load).toHaveBeenCalledTimes(2)
 } finally { consoleError.mockRestore() }
})

it('routes history Back to the pending feature cancellation instead of Home', () => {
 const cancel=vi.fn(), home=vi.fn()
 const Feature=deferredFeature(()=>new Promise<never>(()=>{}),'월별 분석')
 render(<BackNavigation root={false} busy={false} onHome={home}><Feature featureProps={{}} onCancel={cancel}/></BackNavigation>)
 fireEvent(window,new PopStateEvent('popstate'))
 expect(cancel).toHaveBeenCalledOnce()
 expect(home).not.toHaveBeenCalled()
})
it('allows closing a pending modal without losing surrounding input or reopening on resolution', async () => {
 let resolve!: (module: {default:()=>React.ReactNode}) => void
 const Feature=deferredFeature(()=>new Promise<{default:()=>React.ReactNode}>(done=>{resolve=done}), '사용 가이드')
 function Host() {
  const [open,setOpen]=useState(true)
  return <><input aria-label="작성 중 입력" defaultValue="보존"/>{open&&<Feature modal featureProps={{}} onCancel={()=>setOpen(false)}/>}</>
 }
 render(<Host/>)
 expect(screen.getByRole('alertdialog')).toHaveTextContent('사용 가이드 불러오는 중')
 fireEvent.click(screen.getByRole('button',{name:'닫기'}))
 await act(async()=>resolve({default:()=> <p>늦게 도착한 화면</p>}))
 expect(screen.queryByText('늦게 도착한 화면')).not.toBeInTheDocument()
 expect(screen.getByLabelText('작성 중 입력')).toHaveValue('보존')
})

it('shows a load failure and retries only after user action', async () => {
 const consoleError=vi.spyOn(console,'error').mockImplementation(()=>{})
 try {
  const load=vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValue({default:()=> <p>분석 화면</p>})
  const Feature=deferredFeature(load,'월별 분석')
  render(<Feature featureProps={{}} onCancel={vi.fn()}/>)
  expect(await screen.findByRole('alert')).toHaveTextContent('월별 분석 화면을 불러오지 못했어요')
  expect(load).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button',{name:'다시 시도'}))
  expect(await screen.findByText('분석 화면')).toBeVisible()
  expect(load).toHaveBeenCalledTimes(2)
 } finally { consoleError.mockRestore() }
})
