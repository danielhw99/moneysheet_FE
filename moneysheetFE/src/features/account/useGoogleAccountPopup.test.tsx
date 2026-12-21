import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {beforeEach,expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import {useGoogleAccountPopup} from './useGoogleAccountPopup'
import {openGoogleLoginPopup,type PopupResult} from '../auth/googleLoginPopup'
import type {GoogleApi} from '../auth/googleApi'
vi.mock('../auth/googleLoginPopup',()=>({openGoogleLoginPopup:vi.fn()}))
vi.mock('../auth/AuthProvider',()=>({authErrorMessage:()=> '인증 실패'}))
mockDialog()
let finish:(result:PopupResult)=>void
const popup={navigate:vi.fn(),cancel:vi.fn(),result:Promise.resolve('returned' as PopupResult)}
beforeEach(()=>{vi.clearAllMocks();popup.result=new Promise(resolve=>{finish=resolve});popup.cancel.mockImplementation(()=>finish('cancelled'));vi.mocked(openGoogleLoginPopup).mockReturnValue(popup)})
function api(status='idle'){return {methods:vi.fn().mockResolvedValue({googleLinked:false}),start:vi.fn().mockResolvedValue('/api/v1/auth/google/authorization/google'),status:vi.fn().mockResolvedValue({status}),cancel:vi.fn().mockResolvedValue(undefined)} as unknown as GoogleApi}
function View({a,complete,purpose='link',sessionKey='session-A',account,navigate}:{account?:{nickname:string;email:string};navigate?:(url:string)=>void;a:GoogleApi;complete:()=>Promise<void>;purpose?:'link'|'reauth'|'email_change';sessionKey?:string}){
 const flow=useGoogleAccountPopup(a,complete,navigate,sessionKey,undefined,account)
 return <><button onClick={()=>void flow.authorize({purpose,...(purpose==='link'?{currentPassword:'test-password'}:{})})}>시작</button>{flow.dialog}{flow.failure&&<p role="alert">{flow.failure}</p>}</>
}
it('opens synchronously and verifies the server before accepting link completion',async()=>{
 const a=api(),complete=vi.fn().mockResolvedValue(undefined)
 render(<View a={a} complete={complete}/>);fireEvent.click(screen.getByText('시작'));expect(openGoogleLoginPopup).toHaveBeenCalledWith('account','login')
 await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce());expect(a.start).toHaveBeenCalledWith({purpose:'link',currentPassword:'test-password'});expect(complete).not.toHaveBeenCalled()
 await act(async()=>finish('returned'));expect(a.status).toHaveBeenCalledOnce();expect(complete).toHaveBeenCalledOnce();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('requires the server reauthenticated result for deletion verification',async()=>{
 const a=api(),complete=vi.fn().mockResolvedValue(undefined);render(<View a={a} complete={complete} purpose="reauth"/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce());await act(async()=>finish('returned'));expect(complete).not.toHaveBeenCalled();expect(screen.getByRole('alert')).toBeVisible()
})
it('accepts verified reauthentication without deleting an account',async()=>{
 const a=api('reauthenticated'),complete=vi.fn().mockResolvedValue(undefined);render(<View a={a} complete={complete} purpose="reauth"/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce());await act(async()=>finish('returned'));expect(complete).toHaveBeenCalledWith('reauth')
})
it('cancels the server flow and preserves the parent without applying completion',async()=>{
 const a=api(),complete=vi.fn();render(<View a={a} complete={complete}/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce());fireEvent.click(screen.getByText('취소'));await waitFor(()=>expect(a.cancel).toHaveBeenCalledOnce());expect(complete).not.toHaveBeenCalled();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
it('offers current-window continuation for blocked popups and can cancel',async()=>{
 vi.mocked(openGoogleLoginPopup).mockReturnValue(null);const a=api(),complete=vi.fn();render(<View a={a} complete={complete}/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(screen.getByText('현재 화면에서 계속')).toBeEnabled());expect(a.start).toHaveBeenCalledOnce();fireEvent.click(screen.getByText('취소'));await waitFor(()=>expect(a.cancel).toHaveBeenCalledOnce());expect(complete).not.toHaveBeenCalled()
})
it('does not navigate when an authorization response arrives after unmount',async()=>{
 const a=api();let resolve!:(url:string)=>void;vi.mocked(a.start).mockReturnValue(new Promise(done=>{resolve=done}));const complete=vi.fn(),view=render(<View a={a} complete={complete}/>);fireEvent.click(screen.getByText('시작'));view.unmount();await act(async()=>resolve('/api/v1/auth/google/authorization/google'));expect(popup.navigate).not.toHaveBeenCalled();expect(complete).not.toHaveBeenCalled()
})

it('restarts a severed flow on explicit continuation and reports a failed restart',async()=>{
 const a=api(),complete=vi.fn();render(<View a={a} complete={complete}/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce());await act(async()=>finish('unavailable'))
 expect(a.cancel).toHaveBeenCalledOnce();vi.mocked(a.start).mockRejectedValueOnce(new Error('network'))
 fireEvent.click(screen.getByText('현재 화면에서 계속'));await screen.findByRole('alert');expect(a.start).toHaveBeenCalledTimes(2);expect(complete).not.toHaveBeenCalled()
})
it('serializes cancellation and preserves the flow when cancellation fails',async()=>{
 vi.mocked(openGoogleLoginPopup).mockReturnValue(null);const a=api(),complete=vi.fn();let reject!:(error:Error)=>void;vi.mocked(a.cancel).mockReturnValue(new Promise((_,fail)=>{reject=fail}))
 render(<View a={a} complete={complete}/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(screen.getByText('취소')).toBeEnabled());fireEvent.click(screen.getByText('취소'));fireEvent.click(screen.getByText('취소'));expect(a.cancel).toHaveBeenCalledOnce();await act(async()=>reject(new Error('network')));expect(screen.getByRole('dialog')).toBeVisible();expect(complete).not.toHaveBeenCalled()
})

it('does not complete after the session changes during the server status query',async()=>{
 const a=api(),complete=vi.fn();let resolve!:(value:Awaited<ReturnType<GoogleApi['status']>>)=>void;vi.mocked(a.status).mockReturnValue(new Promise(done=>{resolve=done}))
 const view=render(<View a={a} complete={complete}/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce());act(()=>finish('returned'));await waitFor(()=>expect(a.status).toHaveBeenCalledOnce());view.rerender(<View a={a} complete={complete} sessionKey="session-B"/>);await act(async()=>resolve({enabled:true,status:'idle',email:null,emailVerificationRequired:false}));expect(complete).not.toHaveBeenCalled()
})
it('accepts completed reauthentication after a popup handle is severed without cancelling',async()=>{
 const a=api('reauthenticated'),complete=vi.fn().mockResolvedValue(undefined);render(<View a={a} complete={complete} purpose="reauth"/>);fireEvent.click(screen.getByText('시작'));await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce());await act(async()=>finish('unavailable'));expect(complete).toHaveBeenCalledWith('reauth');expect(a.cancel).not.toHaveBeenCalled()
})

it('shows the connected account before starting reauthentication and never opens another window',async()=>{
 const a=api(),complete=vi.fn(),navigate=vi.fn(),account={nickname:'테스트',email:'linked@example.com'}
 render(<View a={a} complete={complete} purpose="reauth" account={account} navigate={navigate}/>);
 fireEvent.click(screen.getByText('시작'));
 expect(screen.getByRole('dialog',{name:'Google 본인 확인'})).toBeVisible();expect(a.start).not.toHaveBeenCalled();expect(openGoogleLoginPopup).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'취소'}));expect(a.cancel).not.toHaveBeenCalled();expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 fireEvent.click(screen.getByText('시작'));fireEvent.click(screen.getByRole('button',{name:'본인 확인할 Google 계정 linked@example.com'}));
 await waitFor(()=>expect(navigate).toHaveBeenCalledOnce());expect(a.start).toHaveBeenCalledWith({purpose:'reauth'});expect(openGoogleLoginPopup).not.toHaveBeenCalled();expect(complete).not.toHaveBeenCalled()
})

it('retries a confirmed reauthentication request directly after a start failure',async()=>{
 const a=api(),navigate=vi.fn();vi.mocked(a.start).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce('/api/v1/auth/google/authorization/google');render(<View a={a} complete={vi.fn()} purpose="reauth" account={{nickname:'테스트',email:'linked@example.com'}} navigate={navigate}/>);
 fireEvent.click(screen.getByText('시작'));fireEvent.click(screen.getByRole('button',{name:'본인 확인할 Google 계정 linked@example.com'}));await screen.findByRole('button',{name:'다시 시도'});fireEvent.click(screen.getByRole('button',{name:'다시 시도'}));await waitFor(()=>expect(navigate).toHaveBeenCalledOnce());expect(a.start).toHaveBeenCalledTimes(2);expect(openGoogleLoginPopup).not.toHaveBeenCalled()
})

it('only accepts email-change-specific verification and recovers a severed completed popup',async()=>{
 const a=api('email_change_verified'),complete=vi.fn().mockResolvedValue(undefined)
 render(<View a={a} complete={complete} purpose="email_change"/>)
 fireEvent.click(screen.getByText('시작'))
 await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce())
 expect(a.start).toHaveBeenCalledWith({purpose:'email_change'})
 expect(openGoogleLoginPopup).toHaveBeenCalledWith('account','reauth')
 await act(async()=>finish('unavailable'))
 expect(complete).toHaveBeenCalledWith('email_change')
 expect(a.cancel).not.toHaveBeenCalled()
})
it('does not use a deletion verification result for email change',async()=>{
 const a=api('reauthenticated'),complete=vi.fn()
 render(<View a={a} complete={complete} purpose="email_change"/>)
 fireEvent.click(screen.getByText('시작'))
 await waitFor(()=>expect(popup.navigate).toHaveBeenCalledOnce())
 await act(async()=>finish('returned'))
 expect(complete).not.toHaveBeenCalled()
 expect(screen.getByRole('alert')).toBeVisible()
})
