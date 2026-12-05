// Preserve the update screen while the new JavaScript bundle is loading.
(() => {
 try {
  const target=JSON.parse(sessionStorage.getItem('moneysheet.pendingUpdate') || 'null')
  if(!target || typeof target.version!=='string' || !/^\d+\.\d+\.\d+$/.test(target.version) || typeof target.startedAt!=='number' || Date.now()-target.startedAt>600000 || target.startedAt>Date.now())return
  const panel=document.createElement('section')
  panel.id='app-update-bootstrap';panel.setAttribute('role','status');panel.setAttribute('aria-live','polite')
  Object.assign(panel.style,{position:'fixed',inset:'0',zIndex:'2147483647',display:'grid',placeContent:'center',gap:'16px',padding:'24px',textAlign:'center',background:'var(--background,#fff)',color:'var(--text,#222)',fontFamily:'sans-serif'})
  const title=document.createElement('h1');title.textContent='업데이트 중입니다'
  const version=document.createElement('p');version.textContent='버전 '+target.version+' 화면을 불러오고 있어요.'
  panel.append(title,version);document.body.append(panel)
 } catch { /* Storage can be unavailable; normal startup must still work. */ }
})()
