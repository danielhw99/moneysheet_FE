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
 expect(screen.getByRole('region',{name:'고정비와 생활 예산 계좌 설명'})).toHaveTextContent('고정비와 생활 예산을 미리 옮겨둘 계좌')
 expect(screen.getByLabelText('생활 예산을 Main 계좌로 이동')).toHaveTextContent('정한 지급일에 생활 예산을 옮겨요')
 expect(screen.queryByText('자세한 설명')).not.toBeInTheDocument()
})
it('allows skipping the new guide without forcing remaining setup navigation',()=>{
 localStorage.clear()
 function Open(){const guide=useOnboarding()!;return <button onClick={guide.openGuide}>open</button>}
 render(<OnboardingProvider userId="new-manual"><Open/><GuideDialog/></OnboardingProvider>)
 fireEvent.click(screen.getByText('open'))
 expect(screen.getByRole('heading',{name:'머니시트 계좌 사용 방법'})).toBeVisible()
 fireEvent.click(screen.getByRole('button',{name:'건너뛰기'}))
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
