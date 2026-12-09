import { useEffect, useRef, useState } from 'react'
import type { BannerAdminApi } from '../../data/bannerAdminApi'
import { bannerStatusLabel, type BannerDetail } from '../banners/model'
import FeedbackDialog from '../../components/FeedbackDialog'
import { adminError } from './form'

export default function BannerList({api,onEdit,onNew,onHistory,onDenied,onBusy}:{api:BannerAdminApi;onEdit:(id:string)=>void;onNew:()=>void;onHistory:(row:BannerDetail)=>void;onDenied:(error:unknown)=>void;onBusy:(value:boolean)=>void}) {
 const [rows,setRows]=useState<BannerDetail[]>([]),[cursor,setCursor]=useState<string|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[archived,setArchived]=useState(false)
 const [action,setAction]=useState<{row:BannerDetail;kind:'visibility'|'delete'}|null>(null),[working,setWorking]=useState(false)
 const alive=useRef(true),sequence=useRef(0),heading=useRef<HTMLHeadingElement>(null),loadingRef=useRef(false)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;sequence.current++}},[])
 const load=async(more=false)=>{
  if(more&&loadingRef.current)return
  const ticket=++sequence.current;loadingRef.current=true;setLoading(true);setError('')
  try{
   const page=await api.list(more?cursor:null,archived)
   if(alive.current&&ticket===sequence.current){setRows(old=>more?Array.from(new Map([...old,...page.items].map(row=>[row.id,row])).values()):page.items);setCursor(page.nextCursor)}
  }catch(failure){onDenied(failure);if(alive.current&&ticket===sequence.current)setError(adminError(failure))}
  finally{if(alive.current&&ticket===sequence.current){setLoading(false);loadingRef.current=false}}
 }
 useEffect(()=>{setRows([]);setCursor(null);void load()},[api,archived])
 const perform=async()=>{
  if(!action||working)return
  setWorking(true);onBusy(true)
  try{
   if(action.kind==='delete')await api.remove(action.row.id,action.row.version)
   else await api.visibility(action.row.id,action.row.version,!action.row.enabled)
   if(alive.current){setAction(null);await load()}
  }catch(failure){onDenied(failure);throw failure}
  finally{if(alive.current){setWorking(false);onBusy(false)}}
 }
 const selected=action?.row
 return <section className="admin-card">
  <div className="admin-subheading"><h2 ref={heading} tabIndex={-1}>배너 목록</h2><button className="admin-primary" disabled={working} onClick={onNew}>배너 등록</button></div>
  <label className="admin-inline"><input type="checkbox" checked={archived} disabled={working||loading} onChange={e=>setArchived(e.target.checked)}/>삭제 항목 포함</label>
  {error&&<div role="alert"><p>{error}</p><button disabled={loading} onClick={()=>void load()}>다시 불러오기</button></div>}
  <div className="admin-banner-list" aria-busy={loading}>
   {rows.map(row=><article key={row.id} className="admin-banner-row">
    {row.image?<img className="admin-thumbnail" src={`${row.image.url}?v=${row.image.checksum}`} alt={row.imageAlt} loading="lazy"/>:<div className="admin-thumbnail admin-no-image">이미지 없음</div>}
    <div className="admin-banner-info"><h3>{row.title}</h3><p>{row.kind==='advertisement'?'외부 광고':'앱 소식'} · {row.placements.map(p=>p==='home'?'홈':'Daily').join('·')} · 순서 {row.displayOrder}</p><p>시작: {row.startsAt?new Date(row.startsAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'제한 없음'}<br/>종료: {row.endsAt?new Date(row.endsAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'제한 없음'}</p></div>
    <span className={`admin-badge admin-status-${row.status}`}>{bannerStatusLabel[row.status]}</span>
    <div className="admin-row-actions"><button disabled={working||row.status==='archived'} onClick={()=>onEdit(row.id)}>편집·미리보기</button><button disabled={working} onClick={()=>onHistory(row)}>변경 이력</button><button disabled={working||row.status==='archived'} onClick={()=>setAction({row,kind:'visibility'})}>{row.enabled?'중단':'게시'}</button><button className="admin-danger" disabled={working||row.status==='archived'} onClick={()=>setAction({row,kind:'delete'})}>삭제</button></div>
   </article>)}
   {loading&&<p role="status">불러오는 중…</p>}
   {!loading&&!error&&!rows.length&&<p>등록된 배너가 없어요.</p>}
  </div>
  {cursor&&<button disabled={loading||working} onClick={()=>void load(true)}>더 불러오기</button>}
  <FeedbackDialog fallbackFocusRef={heading} focusAfterConfirm="fallback" open={!!action} mode="confirm" title={action?.kind==='delete'?'배너를 삭제할까요?':selected?.enabled?'배너 노출을 중단할까요?':'저장된 배너를 게시할까요?'}
   description={selected?`${selected.title} · ${action?.kind==='delete'?'삭제하면 사용자 화면에서 사라집니다. 잠시 숨기려면 중단을 사용해 주세요.':selected.enabled?'다음 조회부터 표시되지 않아요.':'설정된 위치와 기간에 표시됩니다.'}`:''}
   danger={action?.kind==='delete'} confirmLabel={action?.kind==='delete'?'삭제':selected?.enabled?'중단':'게시'} confirmDisabled={working} onClose={()=>setAction(null)} onConfirm={perform}/>
 </section>
}
