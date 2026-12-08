import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { mockDialog } from '../../test/mockDialog'
import { tutorialPages } from './tutorialPages'
import GuideDialog from './GuideDialog'
import { OnboardingProvider, useOnboarding } from './OnboardingProvider'
mockDialog()

it('shows a short caption below the first and last images without a details control',()=>{
 localStorage.clear()
 function Open(){const guide=useOnboarding()!;return <button onClick={guide.openGuide}>open</button>}
 render(<OnboardingProvider userId="bookend-guide"><Open/><GuideDialog/></OnboardingProvider>)
 fireEvent.click(screen.getByText('open'))
 expect(screen.queryByText('자세한 설명')).not.toBeInTheDocument()
 expect(screen.getByText('한 달의 돈 흐름을, 한눈에.')).toBeVisible()
 for(let i=0;i<10;i++)fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 expect(screen.queryByText('자세한 설명')).not.toBeInTheDocument()
 expect(screen.getByText('이제, 머니시트를 시작해요.')).toBeVisible()
})

it('preserves approved guide sentences, examples, tips and current installation guidance',()=>{
 const copy=JSON.stringify(tutorialPages.map(({image,...page})=>page))
 expect(createHash('sha256').update(copy).digest('hex')).toBe('1ac2a97b174141695cc41a70b9c036832581d12f2f31220975cce0ec63a496d7')
})
it('provides a real visual asset for every page from2 through10',()=>{
 for(const page of tutorialPages.slice(1,10)){
  expect(page.image?.src).toMatch(/^guides\/visual\/.*\.svg$/)
  expect(existsSync('public/'+page.image?.src)).toBe(true)
  expect(page.image?.alt.length).toBeGreaterThan(20)
 }
 expect(tutorialPages[0].image?.src).toContain('01-welcome.svg')
 expect(tutorialPages[10].image?.src).toContain('11-finish.svg')
})
it('shows an image first and keeps the original explanation behind an expandable section',()=>{
 localStorage.clear()
 function Open(){const guide=useOnboarding()!;return <button onClick={guide.openGuide}>open</button>}
 render(<OnboardingProvider userId="visual-guide"><Open/><GuideDialog/></OnboardingProvider>)
 fireEvent.click(screen.getByText('open'))
 fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 for(let index=1;index<=9;index++){
  const page=tutorialPages[index]
  expect(screen.getByRole('img',{name:page.image!.alt})).toBeInTheDocument()
  const details=screen.getByText('자세한 설명').closest('details')!
  expect(details).not.toHaveAttribute('open')
  expect(details).toHaveTextContent(page.lead)
  for(const paragraph of page.paragraphs.filter(text=>text.trim()&&text!=='ㅤ'))expect(details).toHaveTextContent(paragraph.trim())
  fireEvent.click(screen.getByText('자세한 설명'))
  expect(details).toHaveAttribute('open')
  fireEvent.click(screen.getByRole('button',{name:/다음:/}))
 }
 expect(screen.getByRole('button',{name:'시작하기'})).toBeInTheDocument()
})
