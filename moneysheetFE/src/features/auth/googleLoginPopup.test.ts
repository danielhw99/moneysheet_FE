import {beforeEach,afterEach,expect,it,vi} from 'vitest'
import {GOOGLE_AUTHORIZATION_URL} from './googleApi'
import {isGooglePopupReturn,openGoogleLoginPopup} from './googleLoginPopup'
beforeEach(()=>{vi.stubGlobal('opener',{closed:false})})
afterEach(()=>{vi.unstubAllGlobals()});
afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();sessionStorage.clear();history.replaceState(null,'','/')})
function child(){const values=new Map<string,string>();return {closed:false,close:vi.fn(),document:{title:'',body:{textContent:''}},sessionStorage:{setItem:(k:string,v:string)=>values.set(k,v),getItem:(k:string)=>values.get(k)??null},location:{href:'about:blank',replace:vi.fn()}}}
it('opens before navigation, restricts the URL and accepts only the owned same-origin callback',async()=>{
 vi.useFakeTimers();const c=child();vi.spyOn(window,'open').mockReturnValue(c as unknown as Window)
 const flow=openGoogleLoginPopup()!;expect(window.open).toHaveBeenCalledOnce();expect(c.location.replace).not.toHaveBeenCalled()
 expect(()=>flow.navigate('https://other.example')).toThrow();flow.navigate(GOOGLE_AUTHORIZATION_URL+'?attempt=12345678-1234-4234-8234-123456789012');expect(c.location.replace).toHaveBeenCalledWith(GOOGLE_AUTHORIZATION_URL+'?attempt=12345678-1234-4234-8234-123456789012')
 const result=vi.fn();void flow.result.then(result);c.location.href='https://other.example/?google=login';await vi.advanceTimersByTimeAsync(400);expect(result).not.toHaveBeenCalled()
 c.location.href=location.origin+'/?google=account';await vi.advanceTimersByTimeAsync(400);expect(result).not.toHaveBeenCalled()
 c.location.href=location.origin+'/?google=login';await vi.advanceTimersByTimeAsync(400);expect(result).toHaveBeenCalledWith('returned');expect(c.close).toHaveBeenCalledOnce();expect(vi.getTimerCount()).toBe(0)
})
it('returns null on block and settles once on cancel',async()=>{
 vi.useFakeTimers();vi.spyOn(window,'open').mockReturnValue(null);expect(openGoogleLoginPopup()).toBeNull()
 const c=child();vi.mocked(window.open).mockReturnValue(c as unknown as Window);const flow=openGoogleLoginPopup()!;flow.cancel();flow.cancel();expect(await flow.result).toBe('cancelled');expect(c.close).toHaveBeenCalledOnce();expect(vi.getTimerCount()).toBe(0)
})
it('handles severed handles and timeout without accepting a result',async()=>{
 vi.useFakeTimers();const c=child();vi.spyOn(window,'open').mockReturnValue(c as unknown as Window);const flow=openGoogleLoginPopup()!;c.closed=true;await vi.advanceTimersByTimeAsync(400);expect(await flow.result).toBe('unavailable')
 c.closed=false;const next=openGoogleLoginPopup()!;await vi.advanceTimersByTimeAsync(600000);expect(await next.result).toBe('unavailable');expect(vi.getTimerCount()).toBe(0)
})
it('intercepts only a marked unexpired login callback before app startup',()=>{
 history.replaceState(null,'','/?google=login');expect(isGooglePopupReturn()).toBe(false)
 sessionStorage.setItem('moneysheet:google-popup:v1',JSON.stringify({id:'attempt',createdAt:Date.now()}));expect(isGooglePopupReturn()).toBe(true)
 sessionStorage.setItem('moneysheet:google-popup:v1',JSON.stringify({id:'attempt',createdAt:Date.now()-600000}));expect(isGooglePopupReturn()).toBe(false)
})

it('account popups reject login callbacks and only intercept their account return',async()=>{
 vi.useFakeTimers();const c=child();vi.spyOn(window,'open').mockReturnValue(c as unknown as Window)
 const popup=openGoogleLoginPopup('account')!,returned=vi.fn();void popup.result.then(returned)
 c.location.href=location.origin+'/?google=login';await vi.advanceTimersByTimeAsync(400);expect(returned).not.toHaveBeenCalled()
 c.location.href=location.origin+'/?google=account';await vi.advanceTimersByTimeAsync(400);expect(returned).toHaveBeenCalledWith('returned')
 history.replaceState(null,'','/?google=account');sessionStorage.setItem('moneysheet:google-popup:v1',JSON.stringify({id:'attempt',createdAt:Date.now(),returnType:'account'}));expect(isGooglePopupReturn()).toBe(true)
 history.replaceState(null,'','/?google=login');expect(isGooglePopupReturn()).toBe(false)
})

it('clears callback markers when the parent is closed or missing',()=>{
 for(const parent of [null,{closed:true}]){
  vi.stubGlobal('opener',parent);history.replaceState(null,'','/?google=login');sessionStorage.setItem('moneysheet:google-popup:v1',JSON.stringify({id:'attempt',createdAt:Date.now()}));expect(isGooglePopupReturn()).toBe(false);expect(sessionStorage.getItem('moneysheet:google-popup:v1')).toBeNull()
 }
})
