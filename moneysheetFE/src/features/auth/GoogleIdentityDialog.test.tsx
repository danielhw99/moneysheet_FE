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
 const callback=config.callback as (value:{credential:string})=>void;vi.mocked(a.credential).mockRejectedValue(new Error('SDK'));act(()=>callback({credential:'test'}));await screen.findByRole('alert');fireEvent.click(screen.getByText('Google 창에서 다시 시도'));await waitFor(()=>expect(fallback).toHaveBeenCalledWith(null,true));expect(legacy).toHaveBeenCalledWith('/auth/google/cancel',undefined,{notifyUnauthorized:false})
})
