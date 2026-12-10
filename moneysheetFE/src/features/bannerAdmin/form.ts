import { defaultBannerColor } from '../banners/appearance'
import { ApiError } from '../../api/httpClient'
import { safeExternalUrl, type AdminIdentity, type BannerDetail, type BannerInput, type BannerKind, type BannerTarget, type Placement } from '../banners/model'
export type BannerForm={title:string;description:string;imageAlt:string;kind:BannerKind;placements:Placement[];order:string;start:string;end:string;action:BannerTarget['type'];url:string;release:string;backgroundColor:string}
export const kst=(value:string|null)=>value?new Date(Date.parse(value)+9*3600000).toISOString().slice(0,19):''
export function initialForm(row:BannerDetail|null):BannerForm {
 return row?{backgroundColor:row.backgroundColor??defaultBannerColor,title:row.title,description:row.description,imageAlt:row.imageAlt,kind:row.kind,placements:(['home','daily'] as const).filter(p=>row.placements.includes(p)),order:String(row.displayOrder),start:kst(row.startsAt),end:kst(row.endsAt),action:row.target.type,url:row.target.type==='external'?row.target.url:'',release:row.target.type==='releaseNotes'?row.target.version:''}
 :{backgroundColor:defaultBannerColor,title:'',description:'',imageAlt:'',kind:'announcement',placements:['home','daily'],order:'0',start:'',end:'',action:'install',url:'',release:''}
}
const invalid=(field:string,message:string):never=>{throw new ApiError(400,'VALIDATION',message,[{field,message}])}
function time(value:string,original:string|null) {
 if(!value)return null
 if(original&&value===kst(original))return original
 if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(value))return invalid('기간','시작·종료 일시를 확인해 주세요.')
 const date=new Date(value+'+09:00')
 if(!Number.isFinite(date.getTime())||kst(date.toISOString()).slice(0,value.length)!==value)return invalid('기간','실제 날짜와 시간을 입력해 주세요.')
 return date.toISOString()
}
export function formInput(form:BannerForm,identity:AdminIdentity,base:BannerDetail|null):BannerInput {
 const title=form.title.trim(),description=form.description.trim(),imageAlt=form.imageAlt.trim()
 if(!title||title.length>80)invalid('제목','제목은 1~80자로 입력해 주세요.')
 if(description.length>300)invalid('설명','설명은 300자까지 입력할 수 있어요.')
 if(!imageAlt||imageAlt.length>200)invalid('이미지 설명','이미지 설명은 1~200자로 입력해 주세요.')
 if(!form.placements.length)invalid('위치','노출 위치를 선택해 주세요.')
 if(!/^\d{1,3}$/.test(form.order)||Number(form.order)>999)invalid('순서','순서는 0~999로 입력해 주세요.')
 const startsAt=time(form.start,base?.startsAt??null),endsAt=time(form.end,base?.endsAt??null)
 if(startsAt&&endsAt&&Date.parse(startsAt)>=Date.parse(endsAt))invalid('기간','종료는 시작보다 뒤여야 해요.')
 let target:BannerTarget
 if(form.kind==='advertisement'||form.action==='external') {
  if(!safeExternalUrl(form.url,identity.allowedExternalHosts))invalid('링크','허용된 호스트의 HTTPS 주소를 입력해 주세요.')
  target={type:'external',url:form.url}
 }else if(form.action==='releaseNotes') {
  if(!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(form.release))invalid('패치노트','패치노트 버전을 선택해 주세요.')
  target={type:'releaseNotes',version:form.release}
 }else if(form.action==='screen')target={type:'screen',screen:'displaySettings'}
 else target={type:'install'}
 if(!/^#[0-9a-fA-F]{6}$/.test(form.backgroundColor))invalid('배경색','배경색을 다시 선택해 주세요.')
 return {backgroundColor:form.backgroundColor.toLowerCase(),title,description,imageAlt,kind:form.kind,placements:form.placements,displayOrder:Number(form.order),startsAt,endsAt,target}
}
export function adminError(error:unknown):string {
 if(error instanceof ApiError){
  if(error.code==='CONFLICT')return '다른 변경사항과 충돌했어요. 입력을 유지하고 최신 내용을 확인해 주세요.'
  return error.fieldErrors.length?error.fieldErrors.map(f=>f.message).join(' '):error.message
 }
 return '처리하지 못했어요. 입력을 유지한 채 다시 시도해 주세요.'
}
