import { ApiError } from '../../api/httpClient'
import { defaultBannerColor } from './appearance'

export type Placement='home'|'daily'
export type BannerKind='announcement'|'advertisement'
export type BannerTarget={type:'screen';screen:'displaySettings'}|{type:'releaseNotes';version:string}|{type:'install'}|{type:'external';url:string}
export type BannerInput={title:string;description:string;imageAlt:string;kind:BannerKind;placements:Placement[];displayOrder:number;startsAt:string|null;endsAt:string|null;target:BannerTarget;backgroundColor?:string}
export type BannerStatus='draft'|'disabled'|'scheduled'|'live'|'expired'|'archived'
export type BannerDetail=BannerInput&{id:string;version:number;enabled:boolean;status:BannerStatus;image:null|{id:string;url:string;mime:string;byteLength:number;width:number;height:number;checksum:string};createdAt:string;updatedAt:string}
export type PublicBanner={id:string;title:string;description:string;imageAlt:string;kind:BannerKind;imageUrl:string;imageVersion:string;target:BannerTarget;backgroundColor?:string}
export type PublicBanners={items:PublicBanner[];nextChangeAt:string|null}
export type BannerPage<T>={items:T[];nextCursor:string|null}
export type BannerChange={id:string;action:string;version:number|null;snapshot:string;createdAt:string}
export type AdminIdentity={userId:string;nickname:string;permissions:string[];imageFormats:string[];maxUploadBytes:number;maxImageDimension:number;maxImagePixels:number;normalizedMaxDimension:number;maxNormalizedBytes:number;allowedExternalHosts:string[]}
const fail=():never=>{throw new ApiError(0,'PROTOCOL','배너 응답을 확인하지 못했어요.')}
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:fail()
const text=(value:unknown,max=2048):string=>typeof value==='string'&&value.length<=max?value:fail()
const integer=(value:unknown,min=0,max=Number.MAX_SAFE_INTEGER):number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max?value:fail()
const bool=(value:unknown):boolean=>typeof value==='boolean'?value:fail()
export const bannerId=(value:unknown):string=>typeof value==='string'&&/^[1-9][0-9]{0,18}$/.test(value)&&BigInt(value)<=9223372036854775807n?value:fail()
const hash=(value:unknown):string=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)?value:fail()
const instant=(value:unknown):string=>typeof value==='string'&&/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(value)&&Number.isFinite(Date.parse(value))?value:fail()
const nullableTime=(value:unknown)=>value===null?null:instant(value)
function array<T>(value:unknown,parse:(item:unknown)=>T,max=100):T[] {
 if(!Array.isArray(value)||value.length>max)fail()
 return (value as unknown[]).map(parse)
}
export function safeExternalUrl(value:string,hosts?:readonly string[]):boolean {
 try{const url=new URL(value);return value.length<=2048&&!/\s/.test(value)&&url.protocol==='https:'&&!url.username&&!url.password&&(!url.port||url.port==='443')&&!/^[\d.]+$/.test(url.hostname)&&!url.hostname.includes(':')&&(!hosts||hosts.includes(url.hostname))}catch{return false}
}
export function parseTarget(value:unknown):BannerTarget {
 const t=object(value)
 if(t.type==='screen'&&t.screen==='displaySettings'&&t.version==null&&t.url==null)return {type:'screen',screen:'displaySettings'}
 if(t.type==='install'&&t.screen==null&&t.version==null&&t.url==null)return {type:'install'}
 if(t.type==='releaseNotes'&&t.screen==null&&t.url==null&&typeof t.version==='string'&&t.version.length<=2048&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(t.version))return {type:'releaseNotes',version:t.version}
 if(t.type==='external'&&t.screen==null&&t.version==null&&typeof t.url==='string'&&safeExternalUrl(t.url))return {type:'external',url:t.url}
 return fail()
}
export function parseBannerColor(value:unknown):string {return value===undefined?defaultBannerColor:typeof value==='string'&&/^#[0-9a-fA-F]{6}$/.test(value)?value.toLowerCase():fail()}
function kind(value:unknown):BannerKind {return value==='announcement'||value==='advertisement'?value:fail()}
function targetFor(value:unknown,k:BannerKind):BannerTarget {const t=parseTarget(value);if(k==='advertisement'&&t.type!=='external')fail();return t}
function placements(value:unknown):Placement[] {
 const result=array(value,item=>item==='home'||item==='daily'?item:fail(),2)
 if(!result.length||new Set(result).size!==result.length)fail()
 return result
}
export function parsePublicBanners(value:unknown):PublicBanners {
 const data=object(value)
 const items=array(data.items,item=>{
  const b=object(item),id=bannerId(b.id),k=kind(b.kind)
  if(b.imageUrl!==`/api/v1/banners/${id}/image`)fail()
  return {id,title:text(b.title,80),description:text(b.description,300),imageAlt:text(b.imageAlt,200),kind:k,imageUrl:b.imageUrl as string,imageVersion:hash(b.imageVersion),target:targetFor(b.target,k),backgroundColor:parseBannerColor(b.backgroundColor)}
 },10)
 if(new Set(items.map(item=>item.id)).size!==items.length)fail()
 return {items,nextChangeAt:nullableTime(data.nextChangeAt)}
}
export function parseBannerDetail(value:unknown):BannerDetail {
 const b=object(value),id=bannerId(b.id),k=kind(b.kind)
 const status=b.status
 if(!['draft','disabled','scheduled','live','expired','archived'].includes(String(status)))fail()
 let image:BannerDetail['image']=null
 if(b.image!==null){const i=object(b.image);if(i.url!==`/api/v1/admin/banners/${id}/image`||!['image/png','image/jpeg'].includes(String(i.mime)))fail();image={id:bannerId(i.id),url:i.url as string,mime:i.mime as string,byteLength:integer(i.byteLength,1,2097152),width:integer(i.width,1,2048),height:integer(i.height,1,2048),checksum:hash(i.checksum)}}
 return {id,version:integer(b.version,1),title:text(b.title,80),description:text(b.description,300),imageAlt:text(b.imageAlt,200),kind:k,placements:placements(b.placements),displayOrder:integer(b.displayOrder,0,999),enabled:bool(b.enabled),startsAt:nullableTime(b.startsAt),endsAt:nullableTime(b.endsAt),target:targetFor(b.target,k),backgroundColor:parseBannerColor(b.backgroundColor),image,status:status as BannerStatus,createdAt:instant(b.createdAt),updatedAt:instant(b.updatedAt)}
}
export function parseBannerPage<T>(value:unknown,parse:(value:unknown)=>T):BannerPage<T> {
 const data=object(value)
 return {items:array(data.items,parse),nextCursor:data.nextCursor===null?null:bannerId(data.nextCursor)}
}
export function parseBannerChange(value:unknown):BannerChange {
 const c=object(value)
 return {id:bannerId(c.id),action:text(c.action,32),version:c.version===null?null:integer(c.version,1),snapshot:text(c.snapshot,20000),createdAt:instant(c.createdAt)}
}
export function parseAdminIdentity(value:unknown):AdminIdentity {
 const a=object(value),permissions=array(a.permissions,v=>text(v,100),20)
 if(!permissions.includes('banners:read')||!permissions.includes('banners:write'))fail()
 return {userId:bannerId(a.userId),nickname:text(a.nickname,50),permissions,imageFormats:array(a.imageFormats,v=>text(v,40),10),maxUploadBytes:integer(a.maxUploadBytes,1),maxImageDimension:integer(a.maxImageDimension,1),maxImagePixels:integer(a.maxImagePixels,1),normalizedMaxDimension:integer(a.normalizedMaxDimension,1),maxNormalizedBytes:integer(a.maxNormalizedBytes,1),allowedExternalHosts:array(a.allowedExternalHosts,v=>text(v,253),100)}
}
export const bannerStatusLabel:Record<BannerStatus,string>={draft:'초안',disabled:'비활성',scheduled:'예약',live:'노출 중',expired:'종료',archived:'삭제'}
