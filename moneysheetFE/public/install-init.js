// Capture installation eligibility before the React bundle is ready.
(() => {
 if(window.__moneysheetInstall)return
 const state={event:null}
 window.__moneysheetInstall=state
 window.addEventListener('beforeinstallprompt',event=>{
  if(typeof event.prompt!=='function')return
  event.preventDefault();state.event=event
 })
 window.addEventListener('appinstalled',()=>{state.event=null})
})()
