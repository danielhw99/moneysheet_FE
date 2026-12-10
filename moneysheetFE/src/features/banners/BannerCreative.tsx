import { bannerStyle } from './appearance'
import type { Placement } from './model'
import '../promotions/promotions.css'

type CreativeProps={image:string|null;imageAlt:string;title:string;description:string;backgroundColor?:string;advertisement?:boolean;onError?:()=>void}
export function BannerCreative({image,imageAlt,title,description,backgroundColor,advertisement=false,onError}:CreativeProps) {
 return <div className="remote-banner-creative" style={bannerStyle(backgroundColor)}>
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
export function BannerPreview({placement,image,imageAlt,title,description,advertisement,backgroundColor}:{placement:Placement;image:string|null;imageAlt:string;title:string;description:string;advertisement:boolean;backgroundColor?:string}) {
 return <section className={`admin-preview-box admin-preview-${placement}`} aria-label={`${placement==='home'?'홈':'Daily'} 미리보기`}>
  <h3>{placement==='home'?'홈 · 달력 위':'Daily · 고정지출 오른쪽'}</h3>
  <div className={`promo-carousel promo-${placement} remote-banner-preview`} style={bannerStyle(backgroundColor)}>
   <BannerCreative {...{image,imageAlt,description,advertisement,backgroundColor}} title={title||'제목을 입력해 주세요.'}/>
  </div>
 </section>
}
