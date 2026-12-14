import { useEffect, useRef, useState, type RefObject } from 'react'
import Icon from '../../components/Icon'
import GuideManualContent from './GuideManualContent'
import type { TutorialPage } from './tutorialPages'

const groups = [
  { title: '계좌와 예산', matches: (id: string) => id.startsWith('account') },
  { title: 'Daily', matches: (id: string) => !id.startsWith('account') && !id.startsWith('monthly') && id !== 'finish' },
  { title: 'Monthly', matches: (id: string) => id.startsWith('monthly') },
]

export default function GuideManual({ pages, onClose, backAction }: {
  pages: readonly TutorialPage[]
  onClose: () => void
  backAction: RefObject<(() => boolean) | null>
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = pages.find(page => page.id === selectedId)
  const title = useRef<HTMLHeadingElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const lastSelected = useRef<string | null>(null)

  useEffect(() => {
    backAction.current = () => {
      if (!selected) return false
      setSelectedId(null)
      return true
    }
    return () => { backAction.current = null }
  }, [backAction, selected])

  useEffect(() => {
    const row = lastSelected.current && document.getElementById('guide-topic-' + lastSelected.current)
    if (!selected && row) {
      row.focus()
      return
    }
    if (body.current) body.current.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [selectedId, selected?.id])

  return <>
    <header className="tutorial-header">
      {selected ? <button type="button" className="text-button" onClick={() => setSelectedId(null)}>‹ 목록</button> : <span>머니시트</span>}
      <button type="button" className="text-button" onClick={onClose}>닫기</button>
    </header>
    <div className="tutorial-body" ref={body}>
      <h2 id="guide-title" ref={title} tabIndex={-1}>{selected?.title ?? '사용 가이드'}</h2>
      {selected ? <GuideManualContent page={selected}/> : <div className="guide-topic-list">
        {groups.map(group => <section key={group.title}>
          <h3>{group.title}</h3>
          <ul>{pages.filter(page => group.matches(page.id)).map(page => <li key={page.id}>
            <button id={'guide-topic-' + page.id} type="button" onClick={() => {
              lastSelected.current = page.id
              setSelectedId(page.id)
            }}>
              <span>{page.title}</span><Icon name="chevron" size={16}/>
            </button>
          </li>)}</ul>
        </section>)}
      </div>}
    </div>
  </>
}
