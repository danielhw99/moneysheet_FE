import { useRef } from 'react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mockDialog } from '../../test/mockDialog'
import { InstallPromptProvider } from '../../pwa/AutoInstallPrompt'
import PromotionCarousel from './PromotionCarousel'
import AppSettings from '../../components/AppSettings'
import { PromotionVisibilityProvider } from './PromotionVisibility'
mockDialog()
beforeEach(()=>vi.spyOn(window,'alert').mockImplementation(()=>{}))
function swipe(dx:number) {
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 fireEvent.touchStart(region,{touches:[{identifier:1,clientX:200,clientY:100}]})
 fireEvent.touchEnd(region,{touches:[],changedTouches:[{identifier:1,clientX:200+dx,clientY:100}]})
 const event=new Event('transitionend',{bubbles:true});Object.defineProperty(event,'propertyName',{value:'transform'})
 fireEvent(region.querySelector('.promo-track')!,event)
}

afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();vi.restoreAllMocks();localStorage.clear()})

it('opens display settings for retro and shows installation instructions on the second slide',async()=>{
 const open=vi.fn(),settings=vi.fn();render(<InstallPromptProvider><PromotionCarousel onOpenRelease={open} onOpenSettings={settings}/></InstallPromptProvider>)
 fireEvent.click(screen.getByRole('button',{name:/레트로 모드 출시/}))
 expect(settings).toHaveBeenCalledTimes(1)
 expect(open).not.toHaveBeenCalled()
 expect(screen.getByRole('button',{name:/레트로 모드 출시/})).toHaveTextContent('화면 설정 열기')
 swipe(-100)
 expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:/Moneysheet Download/}))
 expect(window.alert).toHaveBeenCalledExactlyOnceWith('Android Chrome: 주소창 오른쪽 ⋮ → 앱 설치 또는 홈 화면에 추가\nSafari: 공유 → 홈 화면에 추가')
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

it('hides the installation promotion after installation',()=>{
 render(<InstallPromptProvider><PromotionCarousel onOpenRelease={vi.fn()}/></InstallPromptProvider>)
 act(()=>window.dispatchEvent(new Event('appinstalled')))
 expect(screen.queryByRole('button',{name:/Moneysheet Download/})).not.toBeInTheDocument()
 expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 expect(screen.getByRole('group',{name:'배너 페이지'}).children).toHaveLength(1)
 expect(screen.queryByRole('button',{name:'다음 소식'})).not.toBeInTheDocument()
})

it('swipes inside the banner without activating a release or installation',()=>{
 const open=vi.fn();render(<PromotionCarousel onOpenRelease={open}/>)
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 fireEvent.touchStart(region,{touches:[{identifier:1,clientX:200,clientY:100}]})
 fireEvent.touchEnd(region,{touches:[],changedTouches:[{identifier:1,clientX:100,clientY:100}]})
 expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:/Moneysheet Download/}),{detail:1})
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(open).not.toHaveBeenCalled()
})

it('keeps disabled promotions from changing pages or navigating',()=>{
 const open=vi.fn();render(<PromotionCarousel onOpenRelease={open} disabled/>)
 fireEvent.click(screen.getByRole('button',{name:/레트로 모드 출시/}))
 expect(screen.getByRole('button',{name:'배너 닫기'})).toBeDisabled();swipe(-100);expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument();expect(open).not.toHaveBeenCalled()
})

it('supports HTTPS advertisement links with safe new-tab attributes',()=>{
 const ad={id:'ad',title:'광고 안내',description:'Example',image:'promotions/retro-v1.webp',tone:'retro' as const,kind:'advertisement' as const,href:'https://example.com/'}
 const view=render(<PromotionCarousel onOpenRelease={vi.fn()} items={[ad]}/>)
 expect(screen.getByRole('link')).toHaveAttribute('href','https://example.com/')
 expect(screen.getByRole('link')).toHaveAttribute('rel','noopener noreferrer sponsored')
 view.rerender(<PromotionCarousel onOpenRelease={vi.fn()} items={[{...ad,href:'javascript:alert(1)'}]}/>)
 expect(screen.queryByRole('link')).not.toBeInTheDocument()
})

it('asks before temporarily hiding the banner and allows cancellation',async()=>{
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 fireEvent.click(screen.getByRole('button',{name:'배너 닫기'}))
 expect(screen.getByRole('dialog',{name:'일시적으로 배너를 제거합니다'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'취소'}))
 expect(screen.getByRole('region',{name:'머니시트 소식'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'배너 닫기'}))
 fireEvent.click(screen.getByRole('button',{name:'배너 숨기기'}))
 expect(screen.queryByRole('region',{name:'머니시트 소식'})).not.toBeInTheDocument()
})

it('loops from the final slide to the first and back without duplicate interactive slides',()=>{
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 swipe(-100);expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
 swipe(-100);expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 swipe(100);expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'다음 소식'})).not.toBeInTheDocument()
 expect(document.querySelectorAll('.promo-slide:not([inert])')).toHaveLength(1)
})

it('keeps hiding across screen remounts, independently by placement, until the provider resets',()=>{
 const view=render(<PromotionVisibilityProvider><PromotionCarousel key="one" onOpenRelease={vi.fn()}/></PromotionVisibilityProvider>)
 fireEvent.click(screen.getByRole('button',{name:'배너 닫기'}));fireEvent.click(screen.getByRole('button',{name:'배너 숨기기'}))
 view.rerender(<PromotionVisibilityProvider><PromotionCarousel key="two" onOpenRelease={vi.fn()}/></PromotionVisibilityProvider>)
 expect(screen.queryByRole('region')).not.toBeInTheDocument()
 view.rerender(<PromotionVisibilityProvider><PromotionCarousel key="daily" placement="daily" onOpenRelease={vi.fn()}/></PromotionVisibilityProvider>)
 expect(screen.getByRole('region')).toBeInTheDocument()
 view.unmount()
 render(<PromotionVisibilityProvider><PromotionCarousel onOpenRelease={vi.fn()}/></PromotionVisibilityProvider>)
 expect(screen.getByRole('region')).toBeInTheDocument()
})

it.each(['accepted','dismissed'])('opens the native installer without a custom dialog: %s',async outcome=>{
 const prompt=vi.fn().mockResolvedValue({outcome})
 render(<InstallPromptProvider><PromotionCarousel onOpenRelease={vi.fn()}/></InstallPromptProvider>)
 const event=new Event('beforeinstallprompt',{cancelable:true});Object.assign(event,{prompt})
 act(()=>window.dispatchEvent(event));swipe(-100)
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:/Moneysheet Download/})))
 expect(prompt).toHaveBeenCalledOnce();expect(window.alert).not.toHaveBeenCalled()
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
 expect(screen.getByRole('button',{name:'Moneysheet 다운로드 (설치 준비 중)'})).toBeDisabled()
})

it('retains keyboard focus on the carousel when changing slides',()=>{
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 const button=screen.getByRole('button',{name:/레트로 모드 출시/})
 button.focus();fireEvent.keyDown(button,{key:'ArrowRight'})
 expect(screen.getByRole('region')).toHaveFocus()
 expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
 const transition=new Event('transitionend',{bubbles:true});Object.defineProperty(transition,'propertyName',{value:'transform'})
 fireEvent(document.querySelector('.promo-track')!,transition)
 fireEvent.keyDown(document.activeElement!,{key:'ArrowLeft'})
 expect(screen.getByRole('region')).toHaveFocus()
 expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
})

it('restores close-button focus on cancel and persistent outside focus after hiding',async()=>{
 function Host(){const fallback=useRef<HTMLElement>(null);return <main ref={fallback} tabIndex={-1} data-testid="banner-host"><PromotionCarousel fallbackFocusRef={fallback} onOpenRelease={vi.fn()}/></main>}
 render(<Host/>)
 const close=screen.getByRole('button',{name:'배너 닫기'})
 close.focus();fireEvent.click(close)
 fireEvent.click(screen.getByRole('button',{name:'취소'}));expect(close).toHaveFocus()
 fireEvent.click(close);fireEvent.click(screen.getByRole('button',{name:'배너 숨기기'}))
 await waitFor(()=>expect(screen.getByTestId('banner-host')).toHaveFocus())
})


it.each(['home','daily'] as const)('automatically advances %s banners after five seconds and loops',placement=>{
 vi.useFakeTimers()
 render(<PromotionCarousel placement={placement} onOpenRelease={vi.fn()}/>)
 act(()=>vi.advanceTimersByTime(4999));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 act(()=>vi.advanceTimersByTime(1));expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
 act(()=>vi.advanceTimersByTime(260))
 act(()=>vi.advanceTimersByTime(4740));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 act(()=>vi.advanceTimersByTime(260))
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
})

it('does not automatically move during disabled, hover, focus or dialog interactions',()=>{
 vi.useFakeTimers()
 const view=render(<><button>바깥 버튼</button><PromotionCarousel onOpenRelease={vi.fn()} disabled/></>)
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 view.rerender(<><button>바깥 버튼</button><PromotionCarousel onOpenRelease={vi.fn()}/></>)
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 fireEvent.mouseEnter(region);act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 fireEvent.mouseLeave(region)
 screen.getByRole('button',{name:/레트로 모드 출시/}).focus()
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 screen.getByRole('button',{name:'바깥 버튼'}).focus()
 fireEvent.click(screen.getByRole('button',{name:'배너 닫기'}))
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'취소'}))
 screen.getByRole('button',{name:'바깥 버튼'}).focus()
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
})

it('skips rotation while the page is hidden or a swipe is in progress',()=>{
 vi.useFakeTimers()
 const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(true)
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 hidden.mockReturnValue(false)
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 fireEvent.touchStart(region,{touches:[{identifier:1,clientX:200,clientY:100}]})
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 fireEvent.touchCancel(region)
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
})


it('shows dot indicators for the active page without number text or playback buttons',()=>{
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 expect(screen.queryByRole('button',{name:/배너 자동 전환/})).not.toBeInTheDocument()
 expect(screen.queryByText(/^\d+ \/ \d+$/)).not.toBeInTheDocument()
 const pages=screen.getByRole('group',{name:'배너 페이지'})
 expect(pages.querySelectorAll('[role="img"]')).toHaveLength(2)
 expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 swipe(-100)
 expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
})


it('shows Moneysheet and Download on separate lines with an installation badge image',()=>{
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 swipe(-100)
 const banner=screen.getByRole('button',{name:'Moneysheet Download 설치'})
 const title=banner.querySelector('.promo-install-title')!
 expect(Array.from(title.children,child=>child.textContent?.trim())).toEqual(['Moneysheet','Download'])
 expect(within(banner).getByRole('img',{name:'설치'})).toHaveAttribute('src','/promotions/install-button-v2.webp')
 expect(within(banner).queryByRole('button')).not.toBeInTheDocument()
})


it.each(['pointerup','pointercancel'])('clears a mouse gesture ending outside the banner on %s',type=>{
 vi.useFakeTimers()
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 const down=new Event('pointerdown',{bubbles:true});Object.assign(down,{pointerType:'mouse',pointerId:7,button:0,clientX:40,clientY:20})
 fireEvent(region,down)
 const end=new Event(type,{bubbles:true});Object.assign(end,{pointerType:'mouse',pointerId:7})
 fireEvent(window,end)
 act(()=>vi.advanceTimersByTime(5000))
 expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
})

it('pauses automatic banners while the real settings navigation is open and resumes when closed',()=>{
 vi.useFakeTimers()
 render(<><AppSettings openGuide={vi.fn()}/><PromotionCarousel onOpenRelease={vi.fn()}/></>)
 fireEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 expect(screen.getByRole('navigation',{name:'앱 설정 항목'})).toBeInTheDocument()
 act(()=>vi.advanceTimersByTime(5000))
 expect(screen.getByRole('img',{name:'1번째 배너',current:true})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'앱 설정'}))
 act(()=>vi.advanceTimersByTime(5000))
 expect(screen.getByRole('img',{name:'2번째 배너',current:true})).toBeInTheDocument()
})
