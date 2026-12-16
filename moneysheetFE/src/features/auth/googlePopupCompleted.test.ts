import {expect,it,vi} from 'vitest'
import {googlePopupCompleted} from './googlePopupCompleted'
import type {GoogleApi} from './googleApi'
it('recovers completed login or signup without cancelling the result',async()=>{
 const api={status:vi.fn().mockResolvedValue({status:'idle'}),session:vi.fn().mockResolvedValue(true)} as unknown as GoogleApi
 expect(await googlePopupCompleted(api,'login')).toBe(true);vi.mocked(api.status).mockResolvedValue({enabled:true,status:'signup_required',email:'a@gmail.com',emailVerificationRequired:false});expect(await googlePopupCompleted(api,'login')).toBe(true)
})
it('requires the expected owner for a recovered link and explicit reauthentication for deletion',async()=>{
 const api={status:vi.fn().mockResolvedValue({status:'idle'}),methods:vi.fn().mockResolvedValue({userId:'B',googleLinked:true})} as unknown as GoogleApi
 expect(await googlePopupCompleted(api,'link','A')).toBe(false);expect(await googlePopupCompleted(api,'link','B')).toBe(true);expect(await googlePopupCompleted(api,'reauth')).toBe(false)
})
