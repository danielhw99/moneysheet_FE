import {StrictMode} from 'react'
import {render,screen,fireEvent,waitFor} from '@testing-library/react'
import {it,expect,vi} from 'vitest'
import {ApiError} from '../../api/httpClient'
import type {DemoAdminApi} from '../../data/demoAdminApi'
import DemoAccountSettings from './DemoAccountSettings'
const account={userId:'7',email:'demo@example.com',revision:1,changesAllowed:false}
function setup(){
 const api={read:vi.fn().mockResolvedValue(account),update:vi.fn(),reset:vi.fn(),onUnauthorized:vi.fn()} satisfies DemoAdminApi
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
it('ignores completion after unmount',async()=>{
 const props=setup();let finish!:(value:typeof account)=>void
 props.api.read.mockReturnValue(new Promise(resolve=>{finish=resolve}))
 const {unmount}=render(<DemoAccountSettings {...props}/>)
 unmount();finish(account)
 await waitFor(()=>expect(props.onBusy).toHaveBeenLastCalledWith(false))
 expect(props.onDenied).not.toHaveBeenCalled()
})
