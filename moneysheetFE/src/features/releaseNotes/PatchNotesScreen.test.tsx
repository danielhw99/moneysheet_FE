import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import PatchNotesScreen from './PatchNotesScreen'
import { parseReleaseNotes, releaseGroups, releaseNotes } from './releaseNotes'

it('shows the latest recorded release and switches to older notes',()=>{
 const back=vi.fn();render(<PatchNotesScreen onBack={back}/>)
 const latest=releaseNotes[0]
 expect(screen.getByRole('button',{name:latest.version})).toHaveAttribute('aria-pressed','true')
 const article=screen.getByRole('article',{name:`${latest.version} 변경사항`})
 for(const title of releaseGroups)expect(within(article).getByRole('heading',{name:title})).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'1.5.0'}))
 expect(screen.getByRole('article',{name:'1.5.0 변경사항'})).toHaveTextContent('레트로 모드')
 expect(screen.queryByRole('article',{name:`${latest.version} 변경사항`})).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}));expect(back).toHaveBeenCalledOnce()
})

it.each(['1.5.0','unknown'])('accepts a requested release or falls back to the latest: %s',version=>{
 render(<PatchNotesScreen onBack={vi.fn()} initialVersion={version}/>)
 const expected=version==='unknown'?releaseNotes[0].version:version
 expect(screen.getByRole('article',{name:`${expected} 변경사항`})).toBeInTheDocument()
})

it('preserves dated release sections and extra notices without inventing undated releases',()=>{
 const source='## 1.2.0 — 2026-12-01\n### 새 기능\n- Feature\nRequires the API.\n## 1.3.0 — 개발 중\n### 새 기능\n- Future'
 expect(parseReleaseNotes(source)).toEqual([{version:'1.2.0',date:'2026-12-01',sections:[{title:'새 기능',items:['Feature']}],notes:['Requires the API.']}])
 expect(releaseNotes.every(note=>note.sections.length===5)).toBe(true)
})

it.each(['1.4.0','1.3.0'])('does not expose developer deployment notices for %s',version=>{
 render(<PatchNotesScreen onBack={vi.fn()} initialVersion={version}/>)
 expect(screen.queryByLabelText('추가 안내')).not.toBeInTheDocument()
 expect(screen.queryByText(/package\.json|BE 분석 API 배포 후/)).not.toBeInTheDocument()
})
