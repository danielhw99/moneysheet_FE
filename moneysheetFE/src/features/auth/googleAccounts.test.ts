import {afterEach,expect,it,vi} from 'vitest'
import {readAccounts,saveAccount,forgetAccount,accountListRevision} from './googleAccounts'
afterEach(()=>{vi.restoreAllMocks();localStorage.clear()})
it('updates accounts without duplicates, limits the list and removes individual entries',()=>{
 for(let id=0;id<6;id++)saveAccount({id:String(id),nickname:'별명',email:`user${id}@example.com`})
 expect(readAccounts()).toHaveLength(5);expect(readAccounts().some(a=>a.id==='0')).toBe(false)
 saveAccount({id:'5',nickname:'수정',email:'updated@example.com'});expect(readAccounts()).toHaveLength(5);expect(readAccounts()[0]?.nickname).toBe('수정')
 forgetAccount('5');expect(readAccounts()).toHaveLength(4)
})
it('rejects malformed persisted data and tolerates unavailable storage',()=>{
 localStorage.setItem('moneysheet:google-accounts:v1',JSON.stringify([null,{id:'x',nickname:'x',email:'bad'}, {id:'x'.repeat(129),nickname:'x',email:'a@example.com'}]));expect(readAccounts()).toEqual([])
 vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw Error('blocked')});vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('blocked')});expect(readAccounts()).toEqual([]);expect(saveAccount({id:'1',nickname:'x',email:'a@example.com'})).toBe(false)
})

it('prevents a late write captured before a different tab removed the account',()=>{
 const account={id:'late',nickname:'닉네임',email:'late@example.com'},before=accountListRevision();saveAccount(account,before)
 localStorage.setItem('moneysheet:google-accounts:v1:revision','another-tab-removal');localStorage.setItem('moneysheet:google-accounts:v1:removed',JSON.stringify(['late']))
 expect(saveAccount(account,before)).toBe(false);expect(readAccounts()).toEqual([])
})
it('hides removed records after a failed write and retries cleanup on the next read',()=>{
 const account={id:'removed',nickname:'닉네임',email:'removed@example.com'};saveAccount(account)
 const remove=vi.spyOn(Storage.prototype,'removeItem').mockImplementation(()=>{throw Error('blocked')});expect(forgetAccount(account.id)).toBe(false);expect(readAccounts()).toEqual([])
 remove.mockRestore();expect(readAccounts()).toEqual([]);expect(localStorage.getItem('moneysheet:google-accounts:v1')).toBeNull()
})
