import {StrictMode} from 'react'
import {render,screen,fireEvent,waitFor,within} from '@testing-library/react'
import {it,expect,vi} from 'vitest'
import {ApiError} from '../../api/httpClient'
import type {DemoAdminApi} from '../../data/demoAdminApi'
import DemoAccountSettings from './DemoAccountSettings'
import {mockDialog} from '../../test/mockDialog'
mockDialog()
const account={userId:'7',email:'demo@example.com',revision:1,changesAllowed:false,baselineSaved:true}
function setup(){
 const api={read:vi.fn().mockResolvedValue(account),update:vi.fn(),reset:vi.fn(),capture:vi.fn(),onUnauthorized:vi.fn()} satisfies DemoAdminApi
 const onDenied=vi.fn(),onBusy=vi.fn()
 return {api,onDenied,onBusy}
}
it('loads in StrictMode and saves the confirmed ID and revision without optimistic permission',async()=>{
 const props=setup();let finish!:(value:typeof account)=>void
 props.api.update.mockReturnValue(new Promise(resolve=>{finish=resolve}))
 render(<StrictMode><DemoAccountSettings {...props}/></StrictMode>)
 expect(await screen.findByText(account.email)).toBeVisible()
 const toggle=screen.getByRole('switch',{name:'계정 변경 허용'})
 expect(toggle).not.toBeChecked()
 fireEvent.click(toggle);fireEvent.click(toggle)
 expect(toggle).toBeDisabled();expect(toggle).not.toBeChecked()
 expect(props.api.update).toHaveBeenCalledTimes(1)
 expect(props.api.update).toHaveBeenCalledWith({expectedUserId:'7',revision:1,changesAllowed:true})
 finish({...account,revision:2,changesAllowed:true})
 expect(await screen.findByText('설정을 저장했어요.')).toBeVisible()
 expect(toggle).toBeChecked()
 expect(props.onBusy).toHaveBeenLastCalledWith(false)
})
it.each([409,500])('requires reread instead of repeating an uncertain write for HTTP %s',async status=>{
 const props=setup();props.api.update.mockRejectedValue(new ApiError(status,'CONFLICT','failed'))
 render(<DemoAccountSettings {...props}/>)
 fireEvent.click(await screen.findByRole('switch'))
 expect(await screen.findByRole('alert')).toBeVisible()
 expect(screen.queryByRole('switch')).not.toBeInTheDocument()
 expect(props.api.update).toHaveBeenCalledTimes(1)
 props.api.read.mockResolvedValue({...account,revision:2,changesAllowed:true})
 fireEvent.click(screen.getByRole('button',{name:'다시 조회'}))
 expect(await screen.findByRole('switch')).toBeChecked()
 expect(props.api.update).toHaveBeenCalledTimes(1)
})
it.each([401,403])('reports lost access for HTTP %s',async status=>{
 const props=setup();const error=new ApiError(status,'FORBIDDEN','권한 없음')
 props.api.read.mockRejectedValue(error)
 render(<DemoAccountSettings {...props}/>)
 expect(await screen.findByRole('alert')).toBeVisible()
 expect(props.onDenied).toHaveBeenCalledWith(error)
 expect(screen.queryByRole('switch')).not.toBeInTheDocument()
})
it('shows an unassigned target without offering a switch',async()=>{
 const props=setup();props.api.read.mockRejectedValue(new ApiError(404,'NOT_FOUND','없음'))
 render(<DemoAccountSettings {...props}/>)
 expect(await screen.findByRole('alert')).toHaveTextContent('등록된 시연 계정이 없습니다.')
 expect(screen.queryByRole('switch')).not.toBeInTheDocument()
})
it('cancels reset without issuing any write',async()=>{
 const props=setup();render(<DemoAccountSettings {...props}/>)
 fireEvent.click(await screen.findByRole('button',{name:'기준 상태로 복원'}))
 const dialog=within(screen.getByRole('dialog',{name:'기준 상태로 복원할까요?'}))
 expect(dialog.getByText(/demo@example.com/)).toBeVisible()
 expect(dialog.getByText(/카테고리·결제수단은 기준 상태로 교체/)).toBeVisible()
 fireEvent.click(dialog.getByRole('button',{name:'취소'}))
 expect(props.api.reset).not.toHaveBeenCalled()
 expect(props.api.update).not.toHaveBeenCalled()
})
it('resets blocked accounts once with the confirmed ID and revision',async()=>{
 const props=setup();let finish!:(value:typeof account)=>void
 props.api.reset.mockReturnValue(new Promise(resolve=>{finish=resolve}))
 render(<DemoAccountSettings {...props}/>)
 fireEvent.click(await screen.findByRole('button',{name:'기준 상태로 복원'}))
 const dialog=screen.getByRole('dialog',{name:'기준 상태로 복원할까요?'})
 fireEvent.click(within(dialog).getByRole('button',{name:'복원'}))
 fireEvent.click(within(dialog).getByRole('button',{name:'복원'}))
 expect(props.api.reset).toHaveBeenCalledTimes(1)
 expect(props.api.reset).toHaveBeenCalledWith({expectedUserId:'7',revision:1})
 expect(screen.getByRole('switch')).toBeDisabled()
 expect(within(dialog).getByRole('button',{name:'취소'})).toBeDisabled()
 finish({...account,revision:2})
 expect(await screen.findByText(/시연 데이터를 기준 상태로 복원했어요/)).toBeVisible()
 expect(screen.getByRole('switch')).not.toBeChecked()
 expect(props.api.update).not.toHaveBeenCalled()
})
it.each([409,500])('clears the stale target and requires reread after reset failure %s',async status=>{
 const props=setup();props.api.reset.mockRejectedValue(new ApiError(status,'CONFLICT','failed'))
 render(<DemoAccountSettings {...props}/>)
 fireEvent.click(await screen.findByRole('button',{name:'기준 상태로 복원'}))
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'복원'}))
 expect(await screen.findByRole('alert')).toBeVisible()
 expect(screen.queryByRole('switch')).not.toBeInTheDocument()
 expect(props.api.reset).toHaveBeenCalledTimes(1)
 props.api.read.mockResolvedValue({...account,revision:2})
 fireEvent.click(screen.getByRole('button',{name:'다시 조회'}))
 await screen.findByRole('switch')
 expect(props.api.reset).toHaveBeenCalledTimes(1)
})
it('ignores reset completion after the administrator screen unmounts',async()=>{
 const props=setup();let finish!:(value:typeof account)=>void
 props.api.reset.mockReturnValue(new Promise(resolve=>{finish=resolve}))
 const view=render(<DemoAccountSettings {...props}/>)
 fireEvent.click(await screen.findByRole('button',{name:'기준 상태로 복원'}))
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'복원'}))
 view.unmount();finish({...account,revision:2})
 await waitFor(()=>expect(props.onBusy).toHaveBeenLastCalledWith(false))
 expect(screen.queryByText(/시연 데이터를 기준 상태로 복원했어요/)).not.toBeInTheDocument()
})
it('ignores completion after unmount',async()=>{
 const props=setup();let finish!:(value:typeof account)=>void
 props.api.read.mockReturnValue(new Promise(resolve=>{finish=resolve}))
 const {unmount}=render(<DemoAccountSettings {...props}/>)
 unmount();finish(account)
 await waitFor(()=>expect(props.onBusy).toHaveBeenLastCalledWith(false))
 expect(props.onDenied).not.toHaveBeenCalled()
})

it('disables capture and restore on legacy server responses while keeping the policy switch usable',async()=>{
 const props=setup();props.api.read.mockResolvedValue({...account,baselineSaved:undefined})
 render(<DemoAccountSettings {...props}/>)
 expect(await screen.findByRole('button',{name:'기준 상태로 복원'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'현재 상태 저장'})).toBeDisabled()
 expect(screen.getByText('현재 연결에서는 시연 데이터 저장·복원을 사용할 수 없습니다.')).toBeVisible()
 expect(screen.getByRole('switch')).toBeEnabled()
 fireEvent.click(screen.getByRole('button',{name:'현재 상태 저장'}))
 fireEvent.click(screen.getByRole('button',{name:'기준 상태로 복원'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 expect(props.api.capture).not.toHaveBeenCalled()
 expect(props.api.reset).not.toHaveBeenCalled()
})
it('allows initial capture but disables restore when the server reports no saved baseline',async()=>{
 const props=setup();props.api.read.mockResolvedValue({...account,baselineSaved:false})
 render(<DemoAccountSettings {...props}/>)
 expect(await screen.findByRole('button',{name:'기준 상태로 복원'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'현재 상태 저장'})).toBeEnabled()
 expect(screen.getByText('저장된 기준 상태가 없습니다. 먼저 현재 상태를 저장해 주세요.')).toBeVisible()
})
it('confirms baseline replacement and stores once with the displayed owner and revision',async()=>{
 const props=setup();let finish!:(value:typeof account)=>void
 props.api.capture.mockReturnValue(new Promise(resolve=>{finish=resolve}))
 render(<DemoAccountSettings {...props}/>)
 fireEvent.click(await screen.findByRole('button',{name:'현재 상태 저장'}))
 const dialog=screen.getByRole('dialog',{name:'현재 상태를 저장할까요?'})
 expect(within(dialog).getByText(/기존 기준 상태/)).toBeVisible()
 fireEvent.click(within(dialog).getByRole('button',{name:'저장'}))
 fireEvent.click(within(dialog).getByRole('button',{name:'저장'}))
 expect(props.api.capture).toHaveBeenCalledTimes(1)
 expect(props.api.capture).toHaveBeenCalledWith({expectedUserId:'7',revision:1})
 expect(props.api.reset).not.toHaveBeenCalled()
 finish({...account,revision:2})
 expect(await screen.findByText('현재 시연 데이터를 기준 상태로 저장했어요.')).toBeVisible()
})
it('cancels capture without changing the existing baseline',async()=>{
 const props=setup();render(<DemoAccountSettings {...props}/>)
 fireEvent.click(await screen.findByRole('button',{name:'현재 상태 저장'}))
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'취소'}))
 expect(props.api.capture).not.toHaveBeenCalled()
})
