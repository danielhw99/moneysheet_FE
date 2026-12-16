import {ApiError,httpClient} from '../../api/httpClient'
import {StrictMode} from 'react'
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import GoogleIdentityDialog from './GoogleIdentityDialog'
import type {GoogleIdentityApi} from './googleIdentity'
mockDialog()
const start={clientId:'client.apps.googleusercontent.com',attemptId:'12345678-1234-1234-1234-123456789012',nonce:'a'.repeat(43)}
let config:Record<string,unknown>
const sdk={initialize:vi.fn((value:Record<string,unknown>)=>{config=value}),renderButton:vi.fn(),prompt:vi.fn(),cancel:vi.fn()}
beforeEach(()=>{vi.clearAllMocks();window.google={accounts:{id:sdk}};config={}})
afterEach(()=>{delete window.google;vi.restoreAllMocks()})
const api=():GoogleIdentityApi=>({start:vi.fn().mockResolvedValue(start),credential:vi.fn().mockResolvedValue(undefined),cancel:vi.fn().mockResolvedValue(undefined)})
it('prepares one server attempt in StrictMode and renders the official FedCM button',async()=>{
 const a=api();const view=render(<StrictMode><GoogleIdentityDialog rememberMe api={a} onClose={vi.fn()} onComplete={vi.fn()} onFallback={vi.fn()}/></StrictMode>)
 await waitFor(()=>expect(sdk.renderButton).toHaveBeenCalledOnce());expect(sdk.prompt).not.toHaveBeenCalled();expect(a.start).toHaveBeenCalledOnce();expect(config).toMatchObject({client_id:start.clientId,nonce:start.nonce,auto_select:false,use_fedcm_for_button:true,button_auto_select:false});view.unmount();expect(a.cancel).toHaveBeenCalledWith(start.attemptId)
})
it('submits a credential once and ignores duplicate callbacks',async()=>{
 const a=api(),complete=vi.fn();let finish!:()=>void;vi.mocked(a.credential).mockReturnValue(new Promise<void>(resolve=>{finish=resolve}));render(<GoogleIdentityDialog rememberMe api={a} onClose={vi.fn()} onComplete={complete} onFallback={vi.fn()}/>);await waitFor(()=>expect(sdk.renderButton).toHaveBeenCalledOnce())
 const callback=config.callback as (value:{credential:string})=>void
 act(()=>{callback({credential:'synthetic-id-token'});callback({credential:'synthetic-id-token'})});expect(a.credential).toHaveBeenCalledOnce();expect(a.credential).toHaveBeenCalledWith(start.attemptId,'synthetic-id-token');expect(complete).not.toHaveBeenCalled()
 await act(async()=>finish());expect(complete).toHaveBeenCalledOnce()
})
it('a late start after unmount is cancelled without displaying a Google prompt',async()=>{
 const a=api();let finish!:(value:typeof start)=>void;vi.mocked(a.start).mockReturnValue(new Promise(resolve=>{finish=resolve}));const view=render(<GoogleIdentityDialog rememberMe api={a} onClose={vi.fn()} onComplete={vi.fn()} onFallback={vi.fn()}/>);view.unmount();await act(async()=>finish(start));expect(a.cancel).toHaveBeenCalledWith(start.attemptId);expect(sdk.initialize).not.toHaveBeenCalled()
})
it('failed cancellation stays visible and late credentials are ignored',async()=>{
 const a=api(),close=vi.fn();vi.mocked(a.cancel).mockRejectedValueOnce(new Error('network'));render(<GoogleIdentityDialog rememberMe api={a} onClose={close} onComplete={vi.fn()} onFallback={vi.fn()}/>);await waitFor(()=>expect(sdk.renderButton).toHaveBeenCalledOnce());const callback=config.callback as (value:{credential:string})=>void
 fireEvent.click(screen.getByRole('button',{name:'취소'}));await screen.findByRole('alert');expect(close).not.toHaveBeenCalled();act(()=>callback({credential:'late-token'}));expect(a.credential).not.toHaveBeenCalled();fireEvent.click(screen.getByRole('button',{name:'취소'}));await waitFor(()=>expect(close).toHaveBeenCalledOnce())
})

it.each([404,503])('uses legacy cancellation when GIS cancellation returns %s',async(status)=>{
 vi.spyOn(window,'open').mockReturnValue(null);const legacy=vi.spyOn(httpClient,'post').mockResolvedValue(undefined),a=api(),fallback=vi.fn();vi.mocked(a.cancel).mockRejectedValue(new ApiError(status,'TEMPORARY_FAILURE','missing'))
 render(<GoogleIdentityDialog rememberMe api={a} onClose={vi.fn()} onComplete={vi.fn()} onFallback={fallback}/>);await waitFor(()=>expect(sdk.renderButton).toHaveBeenCalledOnce())
 const callback=config.callback as (value:{credential:string})=>void;vi.mocked(a.credential).mockRejectedValue(new Error('SDK'));act(()=>callback({credential:'test'}));await screen.findByRole('alert');fireEvent.click(screen.getByText('Google 창에서 다시 시도'));await waitFor(()=>expect(fallback).toHaveBeenCalledWith(null,true,undefined));expect(legacy).toHaveBeenCalledWith('/auth/google/cancel',undefined,{notifyUnauthorized:false})
})

it('keeps saved accounts in the bottom dialog before redirect authentication',async()=>{
 localStorage.setItem('moneysheet:google-accounts:v1',JSON.stringify([{id:'bottom-sheet-user',nickname:'저장한 닉네임',email:'saved@example.com'}]))
 try{
  const a=api(),redirect=vi.fn();render(<GoogleIdentityDialog rememberMe redirect onRedirect={redirect} api={a} onClose={vi.fn()} onComplete={vi.fn()} onFallback={vi.fn()}/>)
  expect(screen.getByRole('dialog',{name:'머니시트에 사용할 계정 선택'})).toBeVisible();expect(screen.getByText('saved@example.com')).toBeVisible();expect(a.start).not.toHaveBeenCalled();expect(sdk.initialize).not.toHaveBeenCalled();expect(redirect).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:/저장한 닉네임/}));expect(redirect).toHaveBeenCalledWith('saved@example.com');expect(a.cancel).not.toHaveBeenCalled()
 }finally{localStorage.removeItem('moneysheet:google-accounts:v1')}
})
it('shows a bottom continue dialog without starting authentication when no accounts are saved',()=>{
 localStorage.removeItem('moneysheet:google-accounts:v1');const a=api(),redirect=vi.fn(),close=vi.fn()
 render(<GoogleIdentityDialog rememberMe redirect onRedirect={redirect} api={a} onClose={close} onComplete={vi.fn()} onFallback={vi.fn()}/>)
 expect(screen.getByRole('dialog',{name:'Google 계정으로 계속하기'})).toBeVisible();expect(a.start).not.toHaveBeenCalled();expect(sdk.initialize).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'취소'}));expect(close).toHaveBeenCalledOnce();expect(a.cancel).not.toHaveBeenCalled();expect(redirect).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('button',{name:'Google 계정으로 계속하기'}));expect(redirect).toHaveBeenCalledOnce()
})

it('passes the selected email and keeps other-account authentication without a hint',()=>{
 localStorage.setItem('moneysheet:google-accounts:v1',JSON.stringify([{id:'a',nickname:'Account A',email:'a@example.com'},{id:'b',nickname:'Account B',email:'b@example.com'}]))
 try{
  const redirect=vi.fn();const view=render(<GoogleIdentityDialog rememberMe redirect onRedirect={redirect} onClose={vi.fn()} onComplete={vi.fn()} onFallback={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button',{name:/Account B/}));expect(redirect).toHaveBeenCalledWith('b@example.com');
  fireEvent.click(screen.getByRole('button',{name:'다른 Google 계정 사용'}));fireEvent.click(screen.getByRole('button',{name:'Google 계정으로 계속하기'}));expect(redirect).toHaveBeenLastCalledWith();view.unmount()
 }finally{localStorage.removeItem('moneysheet:google-accounts:v1')}
})

it('keeps the selected account when switching from GIS to the server',async()=>{
 const key='moneysheet:google-accounts:v1'
 localStorage.setItem(key,JSON.stringify([{id:'a',nickname:'Account A',email:'a@example.com'}]))
 try{
  vi.spyOn(window,'open').mockReturnValue(null)
  const a=api(),fallback=vi.fn()
  vi.mocked(a.start).mockRejectedValue(new Error('offline'))
  render(<GoogleIdentityDialog rememberMe api={a} onClose={vi.fn()} onComplete={vi.fn()} onFallback={fallback}/>)
  fireEvent.click(screen.getByRole('button',{name:/Account A/}))
  fireEvent.click(await screen.findByText('Google 창에서 다시 시도'))
  await waitFor(()=>expect(fallback).toHaveBeenCalledWith(null,true,'a@example.com'))
 }finally{localStorage.removeItem(key)}
})

it('does not redirect using an account removed while the dialog was open',()=>{
 const key='moneysheet:google-accounts:v1'
 localStorage.setItem(key,JSON.stringify([{id:'removed-in-other-tab',nickname:'Removed',email:'removed@example.com'}]))
 const redirect=vi.fn()
 render(<GoogleIdentityDialog rememberMe redirect onRedirect={redirect} onClose={vi.fn()} onComplete={vi.fn()} onFallback={vi.fn()}/>)
 localStorage.setItem(key+':removed',JSON.stringify(['removed-in-other-tab']))
 try{fireEvent.click(screen.getByRole('button',{name:/Removed/}));expect(redirect).not.toHaveBeenCalled();expect(screen.queryByText('removed@example.com')).not.toBeInTheDocument()}
 finally{localStorage.removeItem(key);localStorage.removeItem(key+':removed')}
})
