import type { Placement } from './model'
import '../promotions/promotions.css'

type CreativeProps={image:string|null;imageAlt:string;title:string;description:string;advertisement?:boolean;onError?:()=>void}
export function BannerCreative({image,imageAlt,title,description,advertisement=false,onError}:CreativeProps) {
 return <div className="remote-banner-creative">
  <div className="remote-banner-copy">
   <strong title={title}>{title}</strong>
   {description&&<span title={description}>{description}</span>}
  </div>
  <div className="remote-banner-media">
   {image?<img src={image} alt={imageAlt} draggable={false} decoding="async" onError={onError}/>:<span className="admin-preview-empty">이미지를 선택해 주세요.</span>}
  </div>
  {advertisement&&<small className="remote-banner-ad">광고</small>}
 </div>
}
export function BannerPreview({placement,image,imageAlt,title,description,advertisement}:{placement:Placement;image:string|null;imageAlt:string;title:string;description:string;advertisement:boolean}) {
 return <section className={`admin-preview-box admin-preview-${placement}`} aria-label={`${placement==='home'?'홈':'Daily'} 미리보기`}>
  <h3>{placement==='home'?'홈 · 달력 위':'Daily · 고정지출 오른쪽'}</h3>
  <div className={`promo-carousel promo-${placement} remote-banner-preview`}>
   <BannerCreative {...{image,imageAlt,description,advertisement}} title={title||'제목을 입력해 주세요.'}/>
  </div>
 </section>
}
