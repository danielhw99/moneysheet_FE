import { tutorialPages } from './tutorialPages'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import GuideDialog from './GuideDialog'
import { OnboardingProvider, useOnboarding } from './OnboardingProvider'
function OpenGuide() { const guide=useOnboarding()!;return <button onClick={guide.openGuide}>open</button> }
function start(){localStorage.clear();HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};const finish=vi.fn();render(<OnboardingProvider userId="guide-user"><OpenGuide/><GuideDialog onFinish={finish}/></OnboardingProvider>);fireEvent.click(screen.getByText('open'));return finish}

it('shows analysis at9, screenshot-based app settings at10 and completion at11',()=>{
 start()
 expect(tutorialPages).toHaveLength(11)
 for(let i=0;i<8;i++)fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 expect(screen.getByText('9 / 11')).toBeInTheDocument()
 expect(screen.getByRole('heading',{name:'월별 분석'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 expect(screen.getByText('10 / 11')).toBeInTheDocument()
 expect(screen.getByRole('img',{name:'앱 설정 버튼과 카테고리·결제수단·고정비·식비·사용 가이드·앱 설치 메뉴'})).toHaveAttribute('src',expect.stringContaining('10-settings.svg'))
 fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 expect(screen.getByText('11 / 11')).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'시작하기'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'이전'}))
 expect(screen.getByRole('heading',{name:'앱 설정'})).toBeInTheDocument()
})

it('walks all pages, preserves previous navigation and resets replay',()=>{
 const finish=start();expect(screen.getByRole('heading',{name:'Moneysheet 사용 방법 가이드'})).toBeInTheDocument();expect(screen.queryByRole('button',{name:'이전'})).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:/다음:/}));expect(screen.getByRole('heading',{name:tutorialPages[1].title})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'이전'}));expect(screen.getByText(`1 / ${tutorialPages.length}`)).toBeInTheDocument()
 for(let i=0;i<tutorialPages.length-1;i++)fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 fireEvent.click(screen.getByRole('button',{name:'시작하기'}));expect(finish).toHaveBeenCalledOnce()
 fireEvent.click(screen.getByText('open'));expect(screen.getByText(`1 / ${tutorialPages.length}`)).toBeInTheDocument()
})
it('omits record button instructions and warns about manual fixed payments',()=>{
 start();for(let i=0;i<3;i++)fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 expect(screen.queryByText(/추가 버튼|기록 선택|내역 제목/)).not.toBeInTheDocument()
 for(let i=0;i<2;i++)fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 expect(screen.getByText('수동으로 모든 고정비 출금 내역을 기록해 주어야 합니다.')).toBeInTheDocument()
})
it('skips and handles Escape without completing a replay',()=>{const finish=start();fireEvent.click(screen.getByRole('button',{name:'건너뛰기'}));expect(finish).toHaveBeenCalledOnce();fireEvent.click(screen.getByText('open'));fireEvent(screen.getByRole('dialog'),new Event('cancel',{bubbles:true,cancelable:true}));expect(finish).toHaveBeenCalledTimes(2)})

it('centers the whole popup horizontally and vertically',()=>{
 vi.stubGlobal('innerWidth',1000);vi.stubGlobal('innerHeight',1000)
 try{start();const dialog=screen.getByRole('dialog');expect(dialog).toHaveStyle({left:'290px',top:'120px',width:'420px',height:'760px'})}
 finally{vi.unstubAllGlobals()}
})

it('shows only a minimal notice after budget setup and keeps the guide available later',async()=>{
 localStorage.clear()
 localStorage.setItem('moneysheet:onboarding:v1:notice-user','overview')
 const finish=vi.fn()
 render(<OnboardingProvider userId="notice-user"><OpenGuide/><GuideDialog onFinish={finish}/></OnboardingProvider>)
 expect(screen.getByRole('alertdialog',{name:'준비가 끝났어요'})).toBeInTheDocument()
 expect(screen.getByText('사용 가이드는 앱 설정에서 언제든 확인할 수 있어요.')).toBeInTheDocument()
 expect(screen.getByRole('img',{name:'앱 설정 메뉴에서 빨간 네모로 강조한 사용 가이드'})).toHaveAttribute('src',expect.stringContaining('guides/usage-guide-location.png'))
 expect(screen.queryByText('1 / 11')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'시작하기'}))
 await waitFor(()=>expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
 expect(finish).toHaveBeenCalledOnce()
 expect(localStorage.getItem('moneysheet:onboarding:v1:notice-user')).toBe('done')
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'Moneysheet 사용 방법 가이드'})).toBeInTheDocument()
})
