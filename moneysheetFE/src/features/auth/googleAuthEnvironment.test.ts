import {afterEach,expect,it,vi} from 'vitest'
import {useGoogleRedirect} from './googleAuthEnvironment'
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()})
it('uses server redirect on iPhone and touch-enabled desktop-mode iPad',()=>{
 vi.spyOn(navigator,'userAgent','get').mockReturnValue('iPhone');expect(useGoogleRedirect()).toBe(true)
 vi.mocked(vi.spyOn(navigator,'userAgent','get')).mockReturnValue('Mac OS X');vi.spyOn(navigator,'platform','get').mockReturnValue('MacIntel');Object.defineProperty(navigator,'maxTouchPoints',{configurable:true,get:()=>5});expect(useGoogleRedirect()).toBe(true);delete (navigator as unknown as {maxTouchPoints?:number}).maxTouchPoints
})
it('uses redirect for installed apps and allows browser popups otherwise',()=>{
 vi.stubGlobal('matchMedia',vi.fn().mockReturnValue({matches:true}));expect(useGoogleRedirect()).toBe(true)
 vi.mocked(window.matchMedia).mockReturnValue({matches:false} as MediaQueryList);expect(useGoogleRedirect()).toBe(false)
})
