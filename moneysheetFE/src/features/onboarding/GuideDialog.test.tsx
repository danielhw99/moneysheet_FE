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
 render(<OnboardingProvider userId="guide-user"><OpenGuide/><GuideDialog paymentMode="monthStart" onFinish={finish}/></OnboardingProvider>)
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeInTheDocument()
 expect(screen.getByRole('region',{name:'Main 계좌 설명'})).toHaveTextContent('가장 많이 사용하는 계좌')
 expect(screen.getByRole('region',{name:'고정비와 생활 예산 계좌 설명'})).toHaveTextContent('고정비와 생활 예산비 관리 계좌')
 expect(screen.queryByText('계좌를 두 가지 역할로 나누어 사용해요.')).not.toBeInTheDocument()
 expect(screen.queryByText('정한 지급일에 생활 예산을 옮겨요')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.getByRole('heading',{name:'생활 예산을 옮겨주세요'})).toBeInTheDocument()
 expect(screen.getByText('지정한 생활 예산비를 Main계좌로 옮겨주세요.')).toBeVisible()
 expect(screen.queryByText('생활 예산 지급')).not.toBeInTheDocument()
 expect(screen.queryByText('고정비 지급')).not.toBeInTheDocument()
 expect(screen.getByRole('region',{name:'고정비 지출 기록'})).toBeVisible()
 expect(screen.getByLabelText('고정비 예시')).toHaveTextContent('통신비')
 expect(screen.getByLabelText('고정비 예시')).toHaveTextContent('월세')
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
 render(<OnboardingProvider userId="notice-user"><OpenGuide/><GuideDialog paymentMode="monthStart" onFinish={finish}/></OnboardingProvider>)
 expect(screen.getByRole('alertdialog',{name:'준비가 끝났어요'})).toBeInTheDocument()
 expect(screen.getByRole('img',{name:'앱 설정 메뉴에서 빨간 네모로 강조한 사용 가이드'})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'시작하기'}))
 await waitFor(()=>expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
 expect(localStorage.getItem('moneysheet:onboarding:v1:notice-user')).toBe('done')
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeInTheDocument()
})

it('shows only the selected three-installment explanation',()=>{
 localStorage.setItem('moneysheet:onboarding:v1:split-user','tutorial')
 render(<OnboardingProvider userId="split-user"><GuideDialog paymentMode="threeInstallments"/></OnboardingProvider>)
 fireEvent.click(screen.getByRole('button',{name:'다음'}))
 expect(screen.getByText('1일·11일·21일에 해당 기간의 생활 예산비를 Main계좌로 옮겨주세요.')).toBeVisible()
 expect(screen.queryByText('지정한 생활 예산비를 Main계좌로 옮겨주세요.')).not.toBeInTheDocument()
 expect(screen.getByRole('region',{name:'고정비 지출 기록'})).toBeVisible()
})

it('restores saved completion without an origin and opens the guide only on request',()=>{
 localStorage.setItem('moneysheet:onboarding:v1:completed-user','complete')
 render(<OnboardingProvider userId="completed-user"><GuideDialog paymentMode="monthStart"/></OnboardingProvider>)
 expect(screen.getByRole('heading',{name:'완료'})).toBeVisible()
 expect(screen.getByText('모든 준비를 마쳤습니다.')).toBeVisible()
 expect(screen.queryByRole('heading',{name:'머니시트 계좌 사용 방법'})).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'사용 가이드 보기'}))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toHaveFocus()
})
