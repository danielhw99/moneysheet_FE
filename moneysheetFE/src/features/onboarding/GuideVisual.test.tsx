import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { mockDialog } from '../../test/mockDialog'
import { tutorialPages } from './tutorialPages'
import GuideManualContent from './GuideManualContent'
import GuideDialog from './GuideDialog'
import { OnboardingProvider, useOnboarding } from './OnboardingProvider'
mockDialog()
it('renders the same new account manual independently for a future detail page',()=>{
 const page=tutorialPages.find(page=>page.id==='accounts')!
 render(<GuideManualContent page={page}/>)
 expect(screen.getByRole('region',{name:'Main 계좌 설명'})).toHaveTextContent('가장 많이 사용하는 계좌')
 expect(screen.getByRole('region',{name:'고정비와 생활 예산 계좌 설명'})).toHaveTextContent('고정비와 생활 예산 관리 계좌')
 expect(screen.queryByLabelText('생활 예산을 Main 계좌로 이동')).not.toBeInTheDocument()
 expect(screen.queryByText('자세한 설명')).not.toBeInTheDocument()
})
it('omits skip and keeps Escape dismissal available',()=>{
 localStorage.clear()
 function Open(){const guide=useOnboarding()!;return <button onClick={guide.openGuide}>open</button>}
 render(<OnboardingProvider userId="new-manual"><Open/><GuideDialog/></OnboardingProvider>)
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeVisible()
 expect(screen.queryByRole('button',{name:'건너뛰기'})).not.toBeInTheDocument()
 expect(screen.getByLabelText('진행 상황').closest('footer')).not.toBeNull()
 fireEvent(screen.getByRole('dialog'),new Event('cancel',{bubbles:true,cancelable:true}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('shares the screenshot-based Daily balance manual with detail-page rendering',()=>{
 const page=tutorialPages.find(page=>page.id==='daily-balance')!
 render(<GuideManualContent page={page}/>)
 expect(screen.getByRole('img',{name:'Daily 예시 화면에서 계산 잔액과 실제 잔액 입력 영역을 빨간 네모로 강조'})).toBeInTheDocument()
 expect(screen.getByRole('region',{name:'계산 잔액 사용 방법'})).toHaveTextContent('예상 잔액과 내 Main 계좌에 잔금을 비교하고 기록할 수 있습니다.')
 expect(screen.queryByText('Daily · 예시 화면')).not.toBeInTheDocument()
 expect(screen.getByRole('img',{name:'체크카드 계좌 잔액의 미입력 아래 빨간 밑줄과 화살표로 여기에 기록 가능해요라고 안내'})).toBeInTheDocument()
 expect(screen.queryByText('실제 잔액을 입력해도 계산 잔액은 바뀌지 않아요.')).not.toBeInTheDocument()
})

it('shares the Daily free-balance screenshot and spending-state explanation',()=>{
 render(<GuideManualContent page={tutorialPages.find(page=>page.id==='daily-free')!}/>)
 expect(screen.getByRole('img',{name:'Daily 예시 화면에서 오늘 여유비 영역을 빨간 네모로 강조'})).toBeInTheDocument()
 expect(screen.getByRole('region',{name:'오늘 여유비 사용 방법'})).toHaveTextContent('여유비는 오늘 생활 예산을 기반으로 계산합니다. 여유비가 적으면 과소비 상태를 의미해요. 여유비를 늘려보세요.')
 expect(screen.getByRole('heading',{name:'여유비를 통해 소비 상태를 파악하세요.'})).toBeInTheDocument()
 expect(screen.getByRole('img',{name:'오늘 생활 예산 11,000원 - 커피 2,000원 ⇒ 여유비 9,000원'})).toBeInTheDocument()
})

it('shares the daily budget guide with the revised explanation',()=>{
 render(<GuideManualContent page={tutorialPages.find(page=>page.id==='daily-budget')!}/>)
 expect(screen.getByRole('img',{name:'Daily 예시 화면에서 오늘 생활 예산 11,000원을 빨간 네모로 강조'})).toBeInTheDocument()
 expect(screen.getByRole('heading',{name:'정해둔 하루 생활 예산을 보여줍니다.'})).toBeVisible()
 expect(screen.getByText('생활 예산을 미리 Main에 입금 해두어, 내가 정해둔 소비량으로 여유비를 계산합니다.')).toBeInTheDocument()
})

it('shares the record-add guide with the annotated Daily action',()=>{
 render(<GuideManualContent page={tutorialPages.find(page=>page.id==='record-add')!}/>)
 expect(screen.getByRole('img',{name:'Daily 내역 섹션 전체를 빨간 네모로 강조'})).toBeInTheDocument()
 expect(screen.getByRole('heading',{name:'지출과 입금을 기록해 보세요.'})).toBeVisible()
 expect(screen.getByRole('region',{name:'내역 추가 방법'})).toHaveTextContent('카테고리와 결제수단·입금 방법을 선택한 뒤 저장하면, 해당 날짜의 내역에 표시돼요.')
})

it('explains friend settlement without duplicating the repayment as transaction income',()=>{
 render(<GuideManualContent page={tutorialPages.find(page=>page.id==='memo')!}/>)
 expect(screen.getByRole('img',{name:'친구 식사비 정산 10,000원이 적힌 Daily 메모 섹션 전체를 빨간 네모로 강조'})).toBeInTheDocument()
 expect(screen.getByRole('heading',{name:'들어오지 않은 정산금을 메모해요.'})).toBeVisible()
 expect(screen.getByRole('region',{name:'친구 정산 메모 사용 방법'})).toHaveTextContent('정산 받아야할 10,000원을 잊기 전 메모에 적어두세요.')
 expect(screen.getByText('메모는 여유비에 반영되지 않습니다. 정산 받았다면 체크박스를 클릭하여 해제할 수 있습니다.')).toBeVisible()
})
