import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import type {HttpClient} from '../../api/httpClient'
beforeEach(()=>{vi.resetModules();delete window.google})
afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();delete window.google;document.head.querySelectorAll('script[src="https://accounts.google.com/gsi/client"]').forEach(value=>value.remove())})
const sdk=()=>({initialize:vi.fn(),renderButton:vi.fn(),prompt:vi.fn(),cancel:vi.fn()})
it('loads a single official script and shares pending initialization',async()=>{
 const {loadGoogleIdentity}=await import('./googleIdentity');const first=loadGoogleIdentity(),second=loadGoogleIdentity();expect(document.head.querySelectorAll('script[src="https://accounts.google.com/gsi/client"]')).toHaveLength(1);const client=sdk();window.google={accounts:{id:client}};document.head.querySelector('script[src="https://accounts.google.com/gsi/client"]')!.dispatchEvent(new Event('load'));expect(await first).toBe(client);expect(await second).toBe(client)
})
it('a blocked SDK fails cleanly and can be retried',async()=>{
 const {loadGoogleIdentity}=await import('./googleIdentity');const first=loadGoogleIdentity();const rejected=expect(first).rejects.toThrow('blocked');document.head.querySelector('script[src="https://accounts.google.com/gsi/client"]')!.dispatchEvent(new Event('error'));await rejected;const next=loadGoogleIdentity();const rejectedNext=expect(next).rejects.toThrow('blocked');document.head.querySelector('script[src="https://accounts.google.com/gsi/client"]')!.dispatchEvent(new Event('error'));await rejectedNext
})
it('does not show a prompt for an abandoned initialization and SDK failure cannot prevent signout',async()=>{
 const client={...sdk(),disableAutoSelect:vi.fn(()=>{throw Error('sdk')})};window.google={accounts:{id:client}};const {showGoogleIdentity,disableGoogleIdentityAutoSelect}=await import('./googleIdentity');await showGoogleIdentity({clientId:'client',attemptId:'attempt',nonce:'nonce'},document.createElement('div'),document.createElement('div'),vi.fn(),vi.fn(),()=>false);expect(client.initialize).not.toHaveBeenCalled();expect(()=>disableGoogleIdentityAutoSelect()).not.toThrow()
})
it('validates the start contract and only sends the credential to the same-origin backend',async()=>{
 const post=vi.fn(),invalidateCsrf=vi.fn();const {createGoogleIdentityApi}=await import('./googleIdentity');const api=createGoogleIdentityApi({post,invalidateCsrf} as unknown as HttpClient);post.mockResolvedValueOnce({clientId:'bad',attemptId:'bad',nonce:'bad'});await expect(api.start(true)).rejects.toMatchObject({code:'PROTOCOL'});post.mockResolvedValue(undefined);await api.credential('attempt','synthetic-token');expect(post).toHaveBeenLastCalledWith('/auth/google/identity/credential',{attemptId:'attempt',credential:'synthetic-token'},{notifyUnauthorized:false});expect(invalidateCsrf).toHaveBeenCalledOnce();await api.cancel('attempt');expect(post).toHaveBeenLastCalledWith('/auth/google/identity/cancel',{attemptId:'attempt'},{notifyUnauthorized:false})
})
