import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import GuideDialog from './GuideDialog'
import { OnboardingProvider, useOnboarding } from './OnboardingProvider'
function OpenGuide() { const guide=useOnboarding()!;return <button onClick={guide.openGuide}>open</button> }
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype,'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype,'close')
beforeEach(() => {
 localStorage.clear()
 Object.defineProperty(HTMLDialogElement.prototype,'showModal',{configurable:true,value:function(this:HTMLDialogElement){this.setAttribute('open','')}})
 Object.defineProperty(HTMLDialogElement.prototype,'close',{configurable:true,value:function(this:HTMLDialogElement){this.removeAttribute('open')}})
})
afterEach(() => {
 cleanup()
 for(const [name,descriptor] of [['showModal',originalShow],['close',originalClose]] as const) {
  if(descriptor) Object.defineProperty(HTMLDialogElement.prototype,name,descriptor)
  else Reflect.deleteProperty(HTMLDialogElement.prototype,name)
 }
 vi.restoreAllMocks()
})
it('opens the new account manual and reuses it when reopened', () => {
 const finish=vi.fn()
 render(<OnboardingProvider userId="guide-user"><OpenGuide/><GuideDialog onFinish={finish}/></OnboardingProvider>)
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeInTheDocument()
 expect(screen.getByRole('region',{name:'Main 계좌 설명'})).toHaveTextContent('가장 많이 사용하는 계좌')
 expect(screen.getByRole('region',{name:'고정비와 생활 예산 계좌 설명'})).toHaveTextContent('고정비와 생활 예산비 관리 계좌')
 expect(screen.queryByText('계좌를 두 가지 역할로 나누어 사용해요.')).not.toBeInTheDocument()
 expect(screen.queryByText('정한 지급일에 생활 예산을 옮겨요')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.getByRole('heading',{name:'생활 예산을 옮겨주세요'})).toBeInTheDocument()
 expect(screen.getByText('월 1회 지급')).toBeVisible()
 expect(screen.getByText('매월 1일에 전액')).toBeVisible()
 expect(screen.getByText('월 3회 지급')).toBeVisible()
 expect(screen.getByText('1일·11일·21일에 분할')).toBeVisible()
 expect(screen.getByText('돈은 은행 앱에서 직접 옮겨주세요.')).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'이전'}))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.queryByRole('img')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(finish).toHaveBeenCalledOnce()
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeInTheDocument()
 fireEvent(screen.getByRole('dialog'),new Event('cancel',{bubbles:true,cancelable:true}))
 expect(finish).toHaveBeenCalledTimes(2)
})
it('keeps the quick setup minimal notice separate from the new manual',async()=>{
 localStorage.setItem('moneysheet:onboarding:v1:notice-user','overview')
 const finish=vi.fn()
 render(<OnboardingProvider userId="notice-user"><OpenGuide/><GuideDialog onFinish={finish}/></OnboardingProvider>)
 expect(screen.getByRole('alertdialog',{name:'준비가 끝났어요'})).toBeInTheDocument()
 expect(screen.getByRole('img',{name:'앱 설정 메뉴에서 빨간 네모로 강조한 사용 가이드'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'시작하기'}))
 await waitFor(()=>expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
 expect(localStorage.getItem('moneysheet:onboarding:v1:notice-user')).toBe('done')
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeInTheDocument()
})
