import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError,createHttpClient } from '../../api/httpClient'
import { createBannerAdminApi, type BannerAdminApi } from '../../data/bannerAdminApi'
import type { AdminIdentity } from '../banners/model'
import { BackNavigation } from '../../navigation/BackNavigation'
import BannerList from './BannerList'
import DemoAccountSettings from './DemoAccountSettings'
import {createDemoAdminApi,type DemoAdminApi} from '../../data/demoAdminApi'
import BannerEditor from './BannerEditor'
import BannerHistory from './BannerHistory'
import { adminError } from './form'
import './admin.css'

type View={type:'home'}|{type:'demo'}|{type:'list'}|{type:'new'}|{type:'edit';id:string}|{type:'history';id:string;title:string}
function Workspace({api,demoApi,identity,onDenied,onLogout,sessionNotice}:{api:BannerAdminApi;demoApi:DemoAdminApi;identity:AdminIdentity;onDenied:(failure:unknown)=>void;onLogout:()=>Promise<void>;sessionNotice:string}) {
 const [view,setView]=useState<View>({type:'home'}),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const alive=useRef(true),loggingOut=useRef(false)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 const leave=async()=>{if(loggingOut.current||busy)return;loggingOut.current=true;setBusy(true);try{await onLogout()}catch(failure){onDenied(failure);if(alive.current)setNotice(adminError(failure))}finally{loggingOut.current=false;if(alive.current)setBusy(false)}}
 const list=()=>setView({type:'list'})
 const title=useRef<HTMLHeadingElement>(null)
 useEffect(()=>{title.current?.focus({preventScroll:true})},[view.type])
 const home=()=>setView({type:'home'})
 const demoAllowed=identity.permissions.includes('demo:manage')
 const back=()=>view.type==='edit'||view.type==='new'||view.type==='history'?list():home()
 return <BackNavigation root={view.type==='home'} busy={busy} onHome={back}><div className="prototype banner-admin">
  <header className="admin-header"><div><strong>MoneySheet · 관리자</strong><span>{import.meta.env.DEV?'개발':'내부 관리'} · {identity.nickname}</span></div><button data-discard-input disabled={busy} onClick={()=>void leave()}>로그아웃</button></header>
  <main>{sessionNotice&&<p className="admin-notice" role="status">{sessionNotice}</p>}{notice&&<p className="admin-notice" role="status">{notice}</p>}
   {(view.type==='list'||view.type==='demo')&&<button className="admin-back" disabled={busy} onClick={home}>관리자 홈으로</button>}
   {view.type==='home'?<section className="admin-card"><h1 ref={title} tabIndex={-1}>관리자 페이지</h1><nav className="admin-home-menu" aria-label="관리 기능"><button onClick={list}><strong>배너 관리</strong><span>배너 등록·게시·변경 이력</span></button><button disabled={!demoAllowed} onClick={()=>setView({type:'demo'})}><strong>시연 계정 관리</strong><span>{demoAllowed?'계정 변경 허용·시연 데이터 관리':'시연 계정 관리 권한이 필요합니다.'}</span></button></nav></section>
    :view.type==='demo'?<section className="admin-card"><h1 ref={title} tabIndex={-1}>시연 계정 관리</h1>{demoAllowed?<DemoAccountSettings api={demoApi} onDenied={onDenied} onBusy={setBusy}/>:<p role="alert">시연 계정 관리 권한이 없습니다.</p>}</section>
    :view.type==='list'?<><h1 ref={title} tabIndex={-1}>배너 관리</h1><BannerList {...{api,onDenied,onBusy:setBusy}} onNew={()=>{setNotice('');setView({type:'new'})}} onEdit={id=>{setNotice('');setView({type:'edit',id})}} onHistory={row=>setView({type:'history',id:row.id,title:row.title})}/></>
    :view.type==='history'?<BannerHistory key={view.id} {...{api,onDenied}} id={view.id} title={view.title} onClose={list}/>
    :<BannerEditor key={view.type==='edit'?view.id:'new'} {...{api,identity,onDenied,onBusy:setBusy}} id={view.type==='edit'?view.id:undefined} onClose={list} onSaved={message=>{setNotice(message);setBusy(false);list()}}/>}
  </main>
 </div></BackNavigation>
}
function Login({api,onAccept}:{api:BannerAdminApi;onAccept:(email:string,password:string)=>Promise<void>}) {
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),working=useRef(false)
 const submit=async(event:FormEvent)=>{event.preventDefault();if(working.current)return;working.current=true;setBusy(true);setError('');try{await onAccept(email,password)}catch(failure){setError(adminError(failure))}finally{working.current=false;setBusy(false)}}
 return <form className="admin-card admin-login" onSubmit={event=>void submit(event)}><h1>관리자 로그인</h1><p>관리 전용 계정으로 직접 로그인해 주세요.</p><label>이메일<input type="email" autoComplete="username" required disabled={busy} value={email} onChange={e=>setEmail(e.target.value)}/></label><label>비밀번호<input type="password" autoComplete="current-password" required disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<button className="admin-primary" disabled={busy}>{busy?'확인 중…':'관리자 로그인'}</button></form>
}
export default function BannerAdminApp({api:implementation,demoApi:demoImplementation}:{api?:BannerAdminApi;demoApi?:DemoAdminApi}={}) {
 const [client]=useState(createHttpClient)
 const [demoApi]=useState(()=>demoImplementation??createDemoAdminApi(client))
 const [api]=useState(()=>implementation??createBannerAdminApi(client)),[identity,setIdentity]=useState<AdminIdentity|null>(null)
 const [phase,setPhase]=useState<'checking'|'login'|'denied'|'error'|'ready'>('checking'),[message,setMessage]=useState(''),[revision,setRevision]=useState(0)
 const epoch=useRef(0),sequence=useRef(0),alive=useRef(true),loggingIn=useRef(false),ready=useRef(false)
 const denied=useCallback((failure:unknown,expected=epoch.current)=>{
  if(!alive.current||expected!==epoch.current||!(failure instanceof ApiError)||![401,403].includes(failure.status)||failure.code==='CSRF_INVALID')return
  epoch.current++;sequence.current++;ready.current=false;setIdentity(null);setRevision(value=>value+1)
  setPhase(failure.status===401?'login':'denied');setMessage(failure.status===401?'로그인이 만료됐어요. 직접 다시 로그인해 주세요.':'관리자 권한을 확인할 수 없어요. 관리 전용 계정으로 직접 로그인해 주세요.')
 },[])
 const check=useCallback(async(initial=false)=>{
  if(loggingIn.current)return
  const ticket=epoch.current,request=++sequence.current
  if(initial){setPhase('checking');setMessage('')}
  try{const user=await api.me();if(alive.current&&ticket===epoch.current&&request===sequence.current){ready.current=true;setIdentity(user);setPhase('ready');setMessage('')}}
  catch(failure){if(!alive.current||ticket!==epoch.current||request!==sequence.current)return;if(failure instanceof ApiError&&[401,403].includes(failure.status))denied(failure,ticket);else{if(initial||!ready.current){ready.current=false;setIdentity(null);setPhase('error')}setMessage(failure instanceof ApiError&&failure.status===404?'관리 경로를 사용할 수 없어요. 내부 연결과 기능 활성화 설정을 확인해 주세요.':adminError(failure))}}
 },[api,denied])
 useEffect(()=>{alive.current=true;void check(true);const unsubscribe=api.onUnauthorized(()=>denied(new ApiError(401,'UNAUTHENTICATED','')));const focus=()=>{if(document.visibilityState==='visible')void check()};window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);return()=>{alive.current=false;sequence.current++;unsubscribe();window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)}},[api,check,denied])
 const login=async(email:string,password:string)=>{
  if(loggingIn.current)return;loggingIn.current=true
  const ticket=++epoch.current;sequence.current++
  try{const user=await api.login(email,password);if(alive.current&&ticket===epoch.current){ready.current=true;setIdentity(user);setPhase('ready');setRevision(value=>value+1);setMessage('')}}
  catch(failure){if(failure instanceof ApiError&&failure.status===403)denied(failure,ticket);else throw failure}
  finally{loggingIn.current=false}
 }
 const logout=async()=>{await api.logout();if(alive.current){epoch.current++;sequence.current++;ready.current=false;setIdentity(null);setRevision(value=>value+1);setPhase('login');setMessage('')}}
 if(phase==='ready'&&identity){const ticket=epoch.current;return <Workspace key={`${identity.userId}:${revision}`} {...{api,demoApi,identity}} sessionNotice={message} onDenied={failure=>denied(failure,ticket)} onLogout={logout}/>}
 return <div className="prototype banner-admin"><main>{message&&<p role="alert" className="admin-notice">{message}</p>}
  {phase==='checking'?<p role="status">관리자 권한 확인 중…</p>:phase==='login'?<Login {...{api}} onAccept={login}/>:<section className="admin-card"><h1>관리자 연결 확인</h1><button onClick={()=>void check(true)}>다시 확인</button>{phase==='denied'&&<button onClick={()=>{void logout().catch(failure=>setMessage(adminError(failure)))}}>다른 계정으로 로그인</button>}</section>}
 </main></div>
}
