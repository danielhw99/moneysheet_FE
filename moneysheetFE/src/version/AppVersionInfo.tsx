import { currentBuildId, currentVersion, compareVersions } from './version'
import { useAppVersion, useReloadApp } from './AppVersionProvider'
import './version.css'

export default function AppVersionInfo({busy=false}:{busy?:boolean}){
 const state=useAppVersion(),reload=useReloadApp(busy)
 const older=state.status==='ready' && !!state.latest && compareVersions(state.latest,currentVersion)<0
 return <section className="app-version-info" aria-label="앱 버전">
  <dl><div><dt>현재 버전</dt><dd>{currentVersion}</dd></div><div><dt>최신 버전</dt><dd>{state.latest ?? '—'}</dd></div><div><dt>현재 배포</dt><dd>{currentBuildId.slice(0,8)}</dd></div>{state.latestBuildId && <div><dt>최신 배포</dt><dd>{state.latestBuildId.slice(0,8)}</dd></div>}</dl>
  <p role="status">{state.status==='loading'?'최신 버전 확인 중…':state.status==='error'?'버전 정보를 확인하지 못했어요.':state.updateAvailable?'새 버전이 있어요. 업데이트해 주세요.':older?'배포 버전이 현재 버전보다 낮아요.':'최신 버전입니다.'}</p>
  {state.status==='error' && <button type="button" className="text-button" onClick={state.retry}>버전 다시 확인</button>}
  {state.updateAvailable && <button type="button" className="text-button" disabled={busy} onClick={reload}>새로고침</button>}
 </section>
}
