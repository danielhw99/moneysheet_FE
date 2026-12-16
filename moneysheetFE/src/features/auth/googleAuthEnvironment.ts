// iOS requires the server redirect flow. Installed apps avoid relying on popup handles.
export function useGoogleRedirect() {
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const installed=window.matchMedia?.('(display-mode: standalone)').matches
  ||(navigator as Navigator & {standalone?:boolean}).standalone===true
 return ios||!!installed
}
