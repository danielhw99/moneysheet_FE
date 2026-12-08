import { useRef } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mockDialog } from '../../test/mockDialog'
import { InstallPromptProvider } from '../../pwa/AutoInstallPrompt'
import PromotionCarousel from './PromotionCarousel'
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
 expect(screen.getByText('2 / 2')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:/Moneysheet 다운로드/}))
 expect(window.alert).toHaveBeenCalledExactlyOnceWith('공유 → 홈 화면에 추가')
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

it('hides the installation promotion after installation',()=>{
 render(<InstallPromptProvider><PromotionCarousel onOpenRelease={vi.fn()}/></InstallPromptProvider>)
 act(()=>window.dispatchEvent(new Event('appinstalled')))
 expect(screen.queryByText('Moneysheet 다운로드')).not.toBeInTheDocument()
 expect(screen.getByText('1 / 1')).toBeInTheDocument()
 expect(screen.queryByRole('button',{name:'다음 소식'})).not.toBeInTheDocument()
})

it('swipes inside the banner without activating a release or installation',()=>{
 const open=vi.fn();render(<PromotionCarousel onOpenRelease={open}/>)
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 fireEvent.touchStart(region,{touches:[{identifier:1,clientX:200,clientY:100}]})
 fireEvent.touchEnd(region,{touches:[],changedTouches:[{identifier:1,clientX:100,clientY:100}]})
 expect(screen.getByText('2 / 2')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:/Moneysheet 다운로드/}),{detail:1})
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();expect(open).not.toHaveBeenCalled()
})

it('keeps disabled promotions from changing pages or navigating',()=>{
 const open=vi.fn();render(<PromotionCarousel onOpenRelease={open} disabled/>)
 fireEvent.click(screen.getByRole('button',{name:/레트로 모드 출시/}))
 expect(screen.getByRole('button',{name:'배너 닫기'})).toBeDisabled();swipe(-100);expect(screen.getByText('1 / 2')).toBeInTheDocument();expect(open).not.toHaveBeenCalled()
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
 swipe(-100);expect(screen.getByText('2 / 2')).toBeInTheDocument()
 swipe(-100);expect(screen.getByText('1 / 2')).toBeInTheDocument()
 swipe(100);expect(screen.getByText('2 / 2')).toBeInTheDocument()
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
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:/Moneysheet 다운로드/})))
 expect(prompt).toHaveBeenCalledOnce();expect(window.alert).not.toHaveBeenCalled()
 expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
 expect(screen.getByRole('button',{name:/Moneysheet 다운로드/})).not.toBeDisabled()
})

it('retains keyboard focus on the carousel when changing slides',()=>{
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 const button=screen.getByRole('button',{name:/레트로 모드 출시/})
 button.focus();fireEvent.keyDown(button,{key:'ArrowRight'})
 expect(screen.getByRole('region')).toHaveFocus()
 expect(screen.getByText('2 / 2')).toBeInTheDocument()
 const transition=new Event('transitionend',{bubbles:true});Object.defineProperty(transition,'propertyName',{value:'transform'})
 fireEvent(document.querySelector('.promo-track')!,transition)
 fireEvent.keyDown(document.activeElement!,{key:'ArrowLeft'})
 expect(screen.getByRole('region')).toHaveFocus()
 expect(screen.getByText('1 / 2')).toBeInTheDocument()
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
 act(()=>vi.advanceTimersByTime(4999));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 act(()=>vi.advanceTimersByTime(1));expect(screen.getByText('2 / 2')).toBeInTheDocument()
 act(()=>vi.advanceTimersByTime(260))
 act(()=>vi.advanceTimersByTime(4740));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 act(()=>vi.advanceTimersByTime(260))
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('2 / 2')).toBeInTheDocument()
})

it('allows pausing and restarting automatic banners while preserving manual swipes',()=>{
 vi.useFakeTimers()
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 fireEvent.click(screen.getByRole('button',{name:'배너 자동 전환 일시정지'}))
 act(()=>vi.advanceTimersByTime(10000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 swipe(-100);expect(screen.getByText('2 / 2')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'배너 자동 전환 시작'}))
 screen.getByRole('button',{name:'배너 자동 전환 일시정지'}).focus()
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
})

it('does not automatically move during disabled, hover, focus or dialog interactions',()=>{
 vi.useFakeTimers()
 const view=render(<><button>바깥 버튼</button><PromotionCarousel onOpenRelease={vi.fn()} disabled/></>)
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 view.rerender(<><button>바깥 버튼</button><PromotionCarousel onOpenRelease={vi.fn()}/></>)
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 fireEvent.mouseEnter(region);act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 fireEvent.mouseLeave(region)
 screen.getByRole('button',{name:/레트로 모드 출시/}).focus()
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 screen.getByRole('button',{name:'바깥 버튼'}).focus()
 fireEvent.click(screen.getByRole('button',{name:'배너 닫기'}))
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'취소'}))
 screen.getByRole('button',{name:'바깥 버튼'}).focus()
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('2 / 2')).toBeInTheDocument()
})

it('skips rotation while the page is hidden or a swipe is in progress',()=>{
 vi.useFakeTimers()
 const hidden=vi.spyOn(document,'hidden','get').mockReturnValue(true)
 render(<PromotionCarousel onOpenRelease={vi.fn()}/>)
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 hidden.mockReturnValue(false)
 const region=screen.getByRole('region',{name:'머니시트 소식'})
 fireEvent.touchStart(region,{touches:[{identifier:1,clientX:200,clientY:100}]})
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('1 / 2')).toBeInTheDocument()
 fireEvent.touchCancel(region)
 act(()=>vi.advanceTimersByTime(5000));expect(screen.getByText('2 / 2')).toBeInTheDocument()
})
