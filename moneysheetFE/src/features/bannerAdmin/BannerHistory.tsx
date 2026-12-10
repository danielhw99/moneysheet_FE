import { useEffect, useRef, useState } from 'react'
import type { BannerAdminApi } from '../../data/bannerAdminApi'
import { parseBannerDetail, type BannerChange } from '../banners/model'
import { adminError } from './form'
const labels:Record<string,string>={created:'초안 생성',updated:'내용 변경','updated.image':'내용·이미지 변경',enabled:'게시',disabled:'중단',archived:'삭제'}
function Snapshot({value}:{value:string}) {
 try{const row=parseBannerDetail(JSON.parse(value));return <dl><dt>제목</dt><dd>{row.title}</dd><dt>종류</dt><dd>{row.kind==='advertisement'?'외부 광고':'앱 소식'}</dd><dt>노출 위치</dt><dd>{row.placements.join(' · ')}</dd><dt>이미지</dt><dd>{row.image?`${row.image.width} × ${row.image.height}`:'없음'}</dd></dl>}
 catch{return <p>저장된 내용은 현재 형식으로 표시할 수 없어요.</p>}
}
export default function BannerHistory({id,title,api,onClose,onDenied}:{id:string;title:string;api:BannerAdminApi;onClose:()=>void;onDenied:(error:unknown)=>void}) {
 const [rows,setRows]=useState<BannerChange[]>([]),[cursor,setCursor]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const alive=useRef(true),working=useRef(false)
 const load=async(more=false)=>{
  if(working.current)return;working.current=true;setBusy(true);setError('')
  try{const page=await api.changes(id,more?cursor:null);if(alive.current){setRows(old=>more?Array.from(new Map([...old,...page.items].map(row=>[row.id,row])).values()):page.items);setCursor(page.nextCursor)}}
  catch(failure){onDenied(failure);if(alive.current)setError(adminError(failure))}
  finally{working.current=false;if(alive.current)setBusy(false)}
 }
 useEffect(()=>{alive.current=true;void load();return()=>{alive.current=false}},[id,api])
 return <section className="admin-card"><button aria-label="뒤로가기" onClick={onClose}>← 목록</button><h2>{title} · 변경 이력</h2>{error&&<div role="alert">{error}<button disabled={busy} onClick={()=>void load()}>다시 불러오기</button></div>}
  <ol className="admin-history">{rows.map(row=><li key={row.id}><strong>{labels[row.action]??row.action}</strong><p>{new Date(row.createdAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} · 버전 {row.version??'—'}</p><details><summary>저장된 내용</summary><Snapshot value={row.snapshot}/></details></li>)}</ol>
  {busy&&<p role="status">불러오는 중…</p>}{!busy&&!error&&!rows.length&&<p>변경 이력이 없어요.</p>}{cursor&&<button disabled={busy} onClick={()=>void load(true)}>더 불러오기</button>}
 </section>
}
