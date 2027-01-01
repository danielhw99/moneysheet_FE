import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/httpClient'
import type { BannerAdminApi } from '../../data/bannerAdminApi'
import type { AdminIdentity, BannerDetail, BannerInput } from '../banners/model'
import { bannerStatusLabel } from '../banners/model'
import { bannerColors } from '../banners/appearance'
import { BannerPreview } from '../banners/BannerCreative'
import { useUnsavedChanges } from '../../navigation/BackNavigation'
import FeedbackDialog from '../../components/FeedbackDialog'
import AppSelect from '../../components/AppSelect'
import { releaseNotes } from '../releaseNotes/releaseNotes'
import { adminError, formInput, initialForm, type BannerForm } from './form'

type Props={id?:string;identity:AdminIdentity;api:BannerAdminApi;onClose:()=>void;onSaved:(message:string)=>void;onDenied:(error:unknown)=>void;onBusy:(busy:boolean)=>void}
type PendingCreate={input:BannerInput;file:File|null;key:string}
export default function BannerEditor({id,identity,api,onClose,onSaved,onDenied,onBusy}:Props) {
 const [base,setBase]=useState<BannerDetail|null|undefined>(id?undefined:null)
 const [form,setForm]=useState(()=>initialForm(null)),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState<string|null>(null)
 const [loading,setLoading]=useState(!!id),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false)
 const [uncertain,setUncertain]=useState<PendingCreate|null>(null),[inspect,setInspect]=useState(false),[latest,setLatest]=useState<BannerDetail|null>(null)
 const [confirm,setConfirm]=useState<BannerInput|null>(null),[reloadOpen,setReloadOpen]=useState(false)
 const alive=useRef(true),working=useRef(false),key=useRef<string|null>(null),loadSequence=useRef(0),imageInput=useRef<HTMLInputElement>(null)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;loadSequence.current++}},[])
 useEffect(()=>{
  if(!file){setPreview(null);return}
  const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url)
 },[file])
 const adopt=(row:BannerDetail)=>{setBase(row);setForm(initialForm(row));setFile(null);if(imageInput.current)imageInput.current.value='';setInspect(false);setLatest(null);setError('');key.current=null}
 const load=async()=>{
  if(!id)return
  const ticket=++loadSequence.current;setLoading(true);setError('')
  try{const row=await api.read(id);if(alive.current&&ticket===loadSequence.current)adopt(row)}
  catch(failure){onDenied(failure);if(alive.current&&ticket===loadSequence.current)setError(adminError(failure))}
  finally{if(alive.current&&ticket===loadSequence.current)setLoading(false)}
 }
 useEffect(()=>{void load()},[id,api])
 const dirty=!!uncertain||!!file||JSON.stringify(form)!==JSON.stringify(initialForm(base??null))
 useUnsavedChanges(dirty)
 const change=<K extends keyof BannerForm>(name:K,value:BannerForm[K])=>{setForm(old=>({...old,[name]:value}));setError('');key.current=null}
 const start=()=>{if(working.current)return false;working.current=true;setBusy(true);onBusy(true);setError('');return true}
 const finish=()=>{working.current=false;if(alive.current){setBusy(false);onBusy(false)}}
 const commit=async(input:BannerInput,publish:boolean)=>{
  if(!start())return
  let known=base??null
  const requestKey=key.current??crypto.randomUUID();key.current=requestKey
  try{
   if(!known){
    known=await api.create(input,file,requestKey)
    if(!alive.current)return
    if(known.status==='archived'){onSaved('같은 요청으로 생성된 배너가 이미 삭제되어 있어요.');return}
    adopt(known)
    if(publish&&known.version===1&&!known.enabled){known=await api.visibility(known.id,known.version,true)}
   }else known=await api.save(known.id,known.version,publish||known.enabled,input,file)
   if(alive.current)onSaved(known.enabled?'배너 변경을 반영했어요.':'초안을 저장했어요.')
  }catch(failure){
   onDenied(failure)
   if(!alive.current)return
   if(!known&&failure instanceof ApiError&&['NETWORK','PROTOCOL'].includes(failure.code))setUncertain({input,file,key:requestKey})
   else if(known&&!base){adopt(known);setNotice('초안은 저장됐지만 게시되지 않았어요. 같은 배너에서 다시 게시할 수 있어요.')}
   else if(base&&failure instanceof ApiError&&['CONFLICT','NETWORK','PROTOCOL'].includes(failure.code))setInspect(true)
   setError(adminError(failure))
  }finally{finish()}
 }
 const resolveCreation=async()=>{
  if(!uncertain||!start())return
  try{
   const row=await api.create(uncertain.input,uncertain.file,uncertain.key)
   if(alive.current)onSaved(row.status==='archived'?'같은 요청으로 생성된 배너가 이미 삭제되어 있어요.':row.enabled?'게시 상태를 확인했어요.':'초안을 저장했어요.')
  }catch(failure){onDenied(failure);if(alive.current)setError(adminError(failure))}finally{finish()}
 }
 const prepare=(publish:boolean)=>{
  if(busy||uncertain||inspect||base===undefined)return
  try{
   const input=formInput(form,identity,base)
   if(publish&&!file&&!base?.image)throw new ApiError(400,'VALIDATION','게시하려면 이미지가 필요해요.')
   if(publish)setConfirm(input);else void commit(input,false)
  }catch(failure){setError(adminError(failure))}
 }
 const checkLatest=async()=>{
  if(!base||!start())return
  try{const row=await api.read(base.id);if(alive.current)setLatest(row)}catch(failure){onDenied(failure);if(alive.current)setError(adminError(failure))}finally{finish()}
 }
 if(base===undefined)return <section className="admin-card"><button type="button" aria-label="뒤로가기" disabled={busy} onClick={onClose}>← 목록</button><h2>배너 편집</h2>{loading?<p role="status">불러오는 중…</p>:<><p role="alert">{error}</p><button onClick={()=>void load()}>다시 불러오기</button></>}</section>
 const image=preview??(base?.image?`${base.image.url}?v=${base.image.checksum}`:null)
 return <section className="admin-editor">
  <header className="admin-subheading"><button type="button" aria-label="뒤로가기" disabled={busy} onClick={onClose}>← 목록</button><h2>{base?'배너 편집':'배너 등록'}</h2><span>{base?bannerStatusLabel[base.status]:'새 초안'}</span></header>
  {notice&&<p role="status" className="admin-notice">{notice}</p>}
  {error&&<p role="alert" className="field-error">{error}</p>}
  {uncertain&&<div className="admin-notice"><p>서버에 저장됐을 수 있어요. 같은 요청으로 결과를 확인해 중복 생성을 막습니다.</p><button disabled={busy} onClick={()=>void resolveCreation()}>저장 결과 확인</button></div>}
  {inspect&&<div className="admin-notice"><p>입력은 유지돼요. 최신 내용을 확인하기 전에는 다시 저장하지 않습니다.</p><button disabled={busy} onClick={()=>void checkLatest()}>최신 상세 확인</button>{latest&&<><p>서버 버전 {latest.version} · {latest.title} · {bannerStatusLabel[latest.status]}</p><button disabled={busy} onClick={()=>setReloadOpen(true)}>최신 내용으로 불러오기</button></>}</div>}
  <div className="admin-editor-layout">
   <form autoComplete="off" className="admin-card admin-form" onSubmit={event=>{event.preventDefault();prepare(base?.enabled??false)}}>
    <fieldset disabled={busy||!!uncertain}>
     <label>종류<AppSelect aria-label="종류" value={form.kind} onValueChange={value=>{change('kind',value==='advertisement'?'advertisement':'announcement');change('action',value==='advertisement'?'external':'install')}}><option value="announcement">앱 소식</option><option value="advertisement">외부 광고</option></AppSelect></label>
     <label>제목<input autoComplete="off" aria-label="제목" maxLength={80} required value={form.title} onChange={e=>change('title',e.target.value)}/></label>
     <p className="admin-help">제목은 30자 이내를 권장해요. 좁은 배치에서는 긴 문구의 일부가 생략될 수 있으니 미리보기로 확인해 주세요.</p>
     <label>설명<textarea autoComplete="off" maxLength={300} value={form.description} onChange={e=>change('description',e.target.value)}/></label>
     <fieldset className="admin-color-palette"><legend>배경색</legend>
      <div className="admin-color-options">{bannerColors.map(color=><label key={color.value} title={color.name} style={{background:color.value}}><input type="radio" name="banner-background" aria-label={`${color.name} 배경`} checked={form.backgroundColor===color.value} onChange={()=>change('backgroundColor',color.value)}/><span aria-hidden="true">{form.backgroundColor===color.value?'✓':''}</span></label>)}</div>
      <label className="admin-custom-color">직접 선택<input type="color" aria-label="직접 배경색 선택" value={form.backgroundColor} onChange={e=>change('backgroundColor',e.target.value)}/><output>{form.backgroundColor}</output></label>
      <p className="admin-help">글자색은 배경에 맞춰 자동 조정해요. 이미지 자체의 배경은 유지되므로 투명 PNG를 권장해요.</p>
     </fieldset>
     <label>이미지 선택<input ref={imageInput} type="file" accept={identity.imageFormats.join(',')} onChange={e=>{
      const selected=e.target.files?.[0];setError('')
      if(!selected)return
      if(!identity.imageFormats.includes(selected.type)||selected.size>identity.maxUploadBytes){setError('JPEG/PNG 형식과 업로드 크기를 확인해 주세요.');e.target.value='';return}
      setFile(selected);key.current=null
     }}/></label>
     <p className="admin-help">JPEG/PNG · 최대 {Math.floor(identity.maxUploadBytes/1024/1024)}MiB. 파일 선택만으로 반영되지 않아요.</p>
     {file&&<button type="button" onClick={()=>{setFile(null);if(imageInput.current)imageInput.current.value='';key.current=null}}>선택 파일 취소</button>}
     <p className="admin-help">그림만 올리고 제목·설명은 아래에서 입력해 주세요. 글씨·로고·버튼을 이미지에 넣지 않는 것을 권장해요. 정사각형(1:1)을 권장하며 가로형(1.91:1)도 비율을 유지해 표시해요.</p>
     <label>이미지 설명<input autoComplete="off" aria-label="이미지 설명" maxLength={200} required value={form.imageAlt} onChange={e=>change('imageAlt',e.target.value)}/></label>
     {form.kind==='announcement'?<>
      <label>클릭 동작<AppSelect aria-label="클릭 동작" value={form.action} onValueChange={value=>change('action',value as BannerForm['action'])}><option value="screen">화면 설정</option><option value="releaseNotes">패치노트</option><option value="install">앱 설치</option><option value="external">링크 열기</option></AppSelect></label>
      {form.action==='releaseNotes'&&<label>패치노트 버전<AppSelect aria-label="패치노트 버전" value={form.release} onValueChange={value=>change('release',value)}><option value="">버전 선택</option>{form.release&&!releaseNotes.some(r=>r.version===form.release)&&<option value={form.release}>{form.release}</option>}{releaseNotes.map(r=><option key={r.version} value={r.version}>{r.version}</option>)}</AppSelect></label>}
     </>:null}
     {(form.kind==='advertisement'||form.action==='external')&&<><label>{form.kind==='advertisement'?'광고 링크':'이동 링크'}<input autoComplete="off" type="url" value={form.url} onChange={e=>change('url',e.target.value)} placeholder="https://"/></label><p className="admin-help">허용 호스트: {identity.allowedExternalHosts.join(', ')||'등록된 호스트 없음'}</p></>}
     <fieldset className="admin-placements"><legend>노출 위치</legend>{(['home','daily'] as const).map(p=><label key={p}><input type="checkbox" checked={form.placements.includes(p)} onChange={e=>change('placements',(['home','daily'] as const).filter(v=>v===p?e.target.checked:form.placements.includes(v)))}/>{p==='home'?'홈':'Daily'}</label>)}</fieldset>
     <label>노출 순서<input autoComplete="off" type="number" min={0} max={999} value={form.order} onChange={e=>change('order',e.target.value)}/></label>
     <label>시작 일시 · 한국시간<input autoComplete="off" type="datetime-local" step="1" value={form.start} onChange={e=>change('start',e.target.value)}/></label>
     <label>종료 일시 · 한국시간<input autoComplete="off" type="datetime-local" step="1" value={form.end} onChange={e=>change('end',e.target.value)}/></label>
     <p className="admin-help">기간을 비우면 제한하지 않아요. 종료 시각부터는 표시되지 않아요.</p>
    </fieldset>
    <div className="admin-actions"><button type="button" disabled={busy} onClick={onClose}>취소</button>
     {!base?.enabled&&<button type="submit" disabled={busy||!!uncertain||inspect}>초안 저장</button>}
     <button type="button" className="admin-primary" disabled={busy||!!uncertain||inspect} onClick={()=>prepare(true)}>{base?.enabled?'변경 반영':'게시하기'}</button>
    </div>
    {busy&&<p role="status">저장 중…</p>}
   </form>
   <aside className="admin-previews"><h2>실제 배치 미리보기</h2>{form.placements.map(placement=><BannerPreview key={placement} {...{placement,image}} title={form.title} description={form.description} imageAlt={form.imageAlt} advertisement={form.kind==='advertisement'} backgroundColor={form.backgroundColor}/>)}<p className="admin-help">클릭 동작: {form.kind==='advertisement'||form.action==='external'?form.url:form.action==='screen'?'화면 설정':form.action==='install'?'앱 설치':`패치노트 ${form.release}`}</p></aside>
  </div>
  <FeedbackDialog open={!!confirm} mode="confirm" title={confirm?.startsAt&&Date.parse(confirm.startsAt)>Date.now()?'배너를 예약 게시할까요?':'배너를 반영할까요?'} description={confirm?`${confirm.title} · ${confirm.placements.map(p=>p==='home'?'홈':'Daily').join('·')} · ${confirm.startsAt??'시작 제한 없음'} ~ ${confirm.endsAt??'종료 제한 없음'}`:''} confirmLabel="게시하기" confirmDisabled={busy} onClose={()=>setConfirm(null)} onConfirm={()=>confirm?commit(confirm,true):undefined}/>
  <FeedbackDialog open={reloadOpen} mode="confirm" title="최신 내용으로 불러올까요?" description="저장하지 않은 입력과 선택 파일은 사라집니다." confirmLabel="불러오기" onClose={()=>setReloadOpen(false)} onConfirm={()=>{if(latest)adopt(latest)}}/>
 </section>
}
