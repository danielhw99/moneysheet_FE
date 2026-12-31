import FeedbackDialog from '../../components/FeedbackDialog'
import { usePromotionVisibility } from './PromotionVisibility'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type TouchEvent, type RefObject } from 'react'
import { usePublicBanners } from './usePublicBanners'
import { bannerStyle } from '../banners/appearance'
import { BannerCreative } from '../banners/BannerCreative'
import type { PublicBanner } from '../banners/model'
import { INSTALL_WAITING_LABEL, useInstallAction } from '../../pwa/AutoInstallPrompt'
import './promotions.css'

export type Promotion = { id: string; title: string; description: string; image: string; tone: 'retro' | 'install' | 'remote'; remote?:{imageAlt:string;backgroundColor?:string} } & (
 { kind: 'release'; version: string } | { kind: 'install' } | { kind: 'settings' } | { kind: 'advertisement'|'external'; href: string }
)
export const promotions: readonly Promotion[] = [
 {id:'retro',kind:'settings',title:'레트로 모드 출시',description:'익숙한 머니시트에 레트로 감성을 더해보세요.',image:'promotions/retro-v1.webp',tone:'retro'},
 {id:'install',kind:'install',title:'Moneysheet Download',description:'',image:'promotions/install-v1.webp',tone:'install'},
]

function fromBanner(item:PublicBanner):Promotion {
 const shared={id:`api-${item.id}`,title:item.title,description:item.description,image:`${item.imageUrl}?v=${item.imageVersion}`,tone:'remote' as const,remote:{imageAlt:item.imageAlt,backgroundColor:item.backgroundColor}}
 switch(item.target.type){case 'screen':return {...shared,kind:'settings'};case 'releaseNotes':return {...shared,kind:'release',version:item.target.version};case 'install':return {...shared,kind:'install'};case 'external':return {...shared,kind:item.kind==='advertisement'?'advertisement':'external',href:item.target.url}}
}
export default function PromotionCarousel({onOpenRelease,onOpenSettings,fallbackFocusRef,placement='home',disabled=false,items,source=import.meta.env.VITE_BANNER_SOURCE==='api'?'api':'static'}:{
 onOpenRelease:(version:string)=>void; onOpenSettings?:()=>void; fallbackFocusRef?:RefObject<HTMLElement|null>; placement?:'home'|'daily'; disabled?:boolean; items?:readonly Promotion[];source?:'static'|'api'
}) {
 const install=useInstallAction()
 const apiMode=items===undefined&&source==='api'
 const serverItems=usePublicBanners(placement,apiMode)
 const sourceItems=useMemo(()=>items??(apiMode?serverItems.map(fromBanner):promotions),[items,apiMode,serverItems])
 const [failedImages,setFailedImages]=useState<Set<string>>(()=>new Set())
 useEffect(()=>setFailedImages(new Set()),[sourceItems])
 const waitingForInstall=install.supported&&!install.event&&!install.manualRequired
 const [hidden,dismiss]=usePromotionVisibility(placement)
 const [closeOpen,setCloseOpen]=useState(false)
 const [hovered,setHovered]=useState(false)
 const carousel=useRef<HTMLElement>(null)
 const visible=sourceItems.filter(item=>!failedImages.has(item.image)&&!(item.kind==='install' && (!install.eligible||install.installed)) && ((item.kind!=='external'&&item.kind!=='advertisement')||/^https:\/\//i.test(item.href)))
 const [cursor,setCursor]=useState(1),[moving,setMoving]=useState(false),[dragX,setDragX]=useState(0)
 const gesture=useRef<{id:number;x:number;y:number}|null>(null),suppressUntil=useRef(0)
 const count=visible.length,loop=count>1
 const signature=visible.map(item=>item.id+':'+item.image).join('|')
 useLayoutEffect(()=>{setCursor(1);setMoving(false);setDragX(0);gesture.current=null},[signature])
 const active=count?((cursor-1)%count+count)%count:0,blocked=disabled||install.installing
 const finish=useCallback(()=>{setCursor(value=>value<=0?count:value>count?1:value);setMoving(false)},[count])
 useEffect(()=>{if(!moving)return;const timer=window.setTimeout(finish,260);return()=>window.clearTimeout(timer)},[moving,finish])
 useEffect(()=>{
  const clearMouseGesture=(event:PointerEvent)=>{
   if(event.pointerType!=='mouse'||gesture.current?.id!==event.pointerId)return
   gesture.current=null;setDragX(0)
  }
  // Element handlers finish normal swipes before these bubbling listeners run.
  window.addEventListener('pointerup',clearMouseGesture)
  window.addEventListener('pointercancel',clearMouseGesture)
  return()=>{window.removeEventListener('pointerup',clearMouseGesture);window.removeEventListener('pointercancel',clearMouseGesture)}
 },[])
 // Reset the five-second period after a manual move. Never move a focused link
 // into an inert slide or interfere with a gesture, dialog or background tab.
 useEffect(()=>{
  if(!loop||blocked||hidden||hovered||closeOpen)return
  const timer=window.setInterval(()=>{
   const focused=document.activeElement
   if(document.hidden||gesture.current||document.querySelector('dialog[open], nav.app-settings-dropdown'))return
   if(carousel.current?.contains(focused))return
   setMoving(true);setCursor(value=>value+1)
  },5000)
  return()=>window.clearInterval(timer)
 },[loop,blocked,hidden,hovered,closeOpen,cursor,count])
 const next=(offset:number)=>{if(!blocked&&!moving&&loop){setMoving(true);setCursor(value=>value+offset)}}
 const activate=async(item:Promotion)=>{
  if(blocked||moving)return
  if(item.kind==='settings'){onOpenSettings?.();return}
  if(item.kind==='release'){onOpenRelease(item.version);return}
  if(item.kind==='install')await install.install()
 }
 const begin=(id:number,x:number,y:number,target:EventTarget|null)=>{
  gesture.current=null
  if(blocked||moving||!loop||document.querySelector('dialog[open]')||(target instanceof Element&&target.closest('.promo-close')))return
  gesture.current={id,x,y}
 }
 const move=(id:number,x:number,y:number)=>{
  const origin=gesture.current
  if(!origin||origin.id!==id)return false
  const dx=x-origin.x,dy=y-origin.y
  if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){gesture.current=null;setDragX(0);return false}
  const width=carousel.current?.clientWidth??300
  setDragX(Math.max(-width,Math.min(width,dx)))
  return Math.abs(dx)>8
 }
 const endPoint=(id:number,x:number,y:number)=>{
  const origin=gesture.current;gesture.current=null;setDragX(0)
  if(!origin||origin.id!==id||blocked||moving)return false
  const dx=x-origin.x,dy=y-origin.y
  if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.5)return false
  suppressUntil.current=Date.now()+450;next(dx<0?1:-1);return true
 }
 const start=(event:TouchEvent<HTMLElement>)=>{
  if(event.touches.length!==1){gesture.current=null;return}
  const touch=event.touches[0];begin(touch.identifier,touch.clientX,touch.clientY,event.target)
 }
 const end=(event:TouchEvent<HTMLElement>)=>{
  if(event.touches.length){gesture.current=null;setDragX(0);return}
  const touch=Array.from(event.changedTouches).find(value=>value.identifier===gesture.current?.id)
  if(touch&&endPoint(touch.identifier,touch.clientX,touch.clientY))event.preventDefault()
 }
 const slides=loop?[visible[count-1],...visible,visible[0]]:visible
 if(!visible.length||hidden)return null
 return <section ref={carousel} tabIndex={0} className={`promo-carousel promo-${placement}`} data-tone={visible[active].tone} style={visible[active].remote?bannerStyle(visible[active].remote?.backgroundColor):undefined} data-no-swipe
  aria-label="머니시트 소식" aria-roledescription="캐러셀" onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onTouchStart={start} onTouchMove={event=>{if(event.touches.length!==1){gesture.current=null;setDragX(0);return}const touch=event.touches[0];move(touch.identifier,touch.clientX,touch.clientY)}} onTouchEnd={end} onTouchCancel={()=>{gesture.current=null;setDragX(0)}}
  onPointerDown={event=>{if(event.pointerType==='mouse'&&event.button===0)begin(event.pointerId,event.clientX,event.clientY,event.target)}}
  onPointerMove={event=>{if(event.pointerType==='mouse'&&move(event.pointerId,event.clientX,event.clientY))event.currentTarget.setPointerCapture(event.pointerId)}}
  onPointerUp={event=>{if(event.pointerType==='mouse'&&endPoint(event.pointerId,event.clientX,event.clientY))event.preventDefault()}}
  onPointerCancel={()=>{gesture.current=null;setDragX(0)}}
  onClickCapture={(event:MouseEvent)=>{if(event.detail>0&&Date.now()<suppressUntil.current){event.preventDefault();event.stopPropagation()}}}
  onKeyDown={event=>{if(document.querySelector('dialog[open]'))return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();if(!blocked&&!moving&&loop){carousel.current?.focus({preventScroll:true});next(event.key==='ArrowRight'?1:-1)}}}}>
  <button type="button" className="promo-close" aria-label="배너 닫기" disabled={blocked} onClick={()=>setCloseOpen(true)}>×</button>
  <div className="promo-window"><div className="promo-track" onTransitionEnd={event=>{if(event.target===event.currentTarget&&event.propertyName==='transform')finish()}} style={{transform:`translateX(calc(-${(loop?cursor:0)*100}% + ${dragX}px))`,transition:dragX!==0||!moving?'none':undefined}}>
   {slides.map((item,position)=>{
    const clone=loop&&(position===0||position===count+1),selected=!clone&&(loop?position-1:position)===active
    const content=item.remote?<BannerCreative image={item.image} imageAlt={item.remote.imageAlt} title={item.title} description={item.description} backgroundColor={item.remote.backgroundColor} advertisement={item.kind==='advertisement'} onError={()=>setFailedImages(previous=>new Set(previous).add(item.image))}/>:<><div className="promo-text">{item.kind==='install'?<><strong className="promo-install-title"><span>Moneysheet</span>{' '}<span className="promo-download-line"><span>{waitingForInstall?'설치 준비 중':'Download'}</span>{' '}<img className="promo-install-badge" src={import.meta.env.BASE_URL+'promotions/install-button-v2.webp'} alt="설치" width={76} height={25} draggable={false}/></span></strong></>:<><small>{item.kind==='advertisement'?'광고':'새 기능'}</small><strong>{item.title}</strong><p>{item.description}</p><span>{item.kind==='settings'?'화면 설정 열기':item.kind==='release'?'패치노트 보기':'자세히 보기'} ↗</span></>}</div><img className="promo-artwork" src={import.meta.env.BASE_URL+item.image} alt="" width={1254} height={1254} loading={selected?'eager':'lazy'} draggable={false} decoding="async"/></>
    return <div key={`${item.id}:${position}`} className="promo-slide" data-tone={item.tone} style={item.remote?bannerStyle(item.remote.backgroundColor):undefined} aria-hidden={!selected} inert={!selected}>
     {clone?<div className={`promo-creative ${item.remote?'promo-remote':''}`}>{content}</div>:(item.kind==='advertisement'||item.kind==='external')?<a className={`promo-creative ${item.remote?'promo-remote':''}`} aria-label={item.remote?`${item.title}${item.kind==='advertisement'?' · 광고':''}`:undefined} href={blocked?undefined:item.href} target="_blank" rel={item.kind==='advertisement'?'noopener noreferrer sponsored':'noopener noreferrer'} aria-disabled={blocked} tabIndex={blocked?-1:0}>{content}</a>
      :<button type="button" className={`promo-creative ${item.remote?'promo-remote':''}`} aria-label={item.kind==='install'&&waitingForInstall?INSTALL_WAITING_LABEL:item.remote?item.title:undefined} title={item.kind==='install'&&waitingForInstall?'설치 준비 중':undefined} disabled={blocked||(item.kind==='install'&&waitingForInstall)} onClick={()=>void activate(item)}>{content}</button>}
    </div>
   })}
  </div></div>
  <div className="promo-controls" role="group" aria-label="배너 페이지">{visible.map((item,index)=><span key={item.id} className="promo-page" role="img" aria-label={`${index+1}번째 배너`} aria-current={index===active?'true':undefined}/>)}</div>
  <FeedbackDialog fallbackFocusRef={fallbackFocusRef} focusAfterConfirm="fallback" open={closeOpen} mode="confirm" title="일시적으로 배너를 제거합니다" description="이 화면의 배너를 숨길까요? 새로고침하면 다시 표시됩니다." cancelLabel="취소" confirmLabel="배너 숨기기" confirmDisabled={blocked} onClose={()=>setCloseOpen(false)} onConfirm={dismiss}/>
 </section>
}
