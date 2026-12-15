import { useEffect, useRef, useState, type RefObject } from 'react'
import { useSlideMotion } from '../../navigation/useSlideMotion'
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
  const topics = pages.filter(page => groups.some(group => group.matches(page.id)))
  const selectedIndex = topics.findIndex(page => page.id === selectedId)
  const selected = topics[selectedIndex]
  const title = useRef<HTMLHeadingElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const motion = useSlideMotion<HTMLDivElement>(selected ? 'detail' : 'list', () => selected ? 'forward' : 'back', true)
  const lastSelected = useRef<string | null>(null)

  const selectTopic = (id: string) => {
    lastSelected.current = id
    setSelectedId(id)
  }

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

  return <div className="guide-slide-viewport guide-manual-viewport" ref={motion}><div className="guide-slide-frame">
    <header className="tutorial-header">
      {selected ? <button type="button" className="text-button" onClick={() => setSelectedId(null)}>‹ 목록</button> : <span>머니시트</span>}
      {!selected && <button type="button" className="text-button" onClick={onClose}>닫기</button>}
    </header>
    <div className="tutorial-body" ref={body}>
      <h2 id="guide-title" ref={title} tabIndex={-1}>{selected?.title ?? '사용 가이드'}</h2>
      {selected ? <GuideManualContent page={selected}/> : <div className="guide-topic-list">
        {groups.map(group => <section key={group.title}>
          <h3>{group.title}</h3>
          <ul>{pages.filter(page => group.matches(page.id)).map(page => <li key={page.id}>
            <button id={'guide-topic-' + page.id} type="button" onClick={() => selectTopic(page.id)}>
              <span>{page.title}</span><Icon name="chevron" size={16}/>
            </button>
          </li>)}</ul>
        </section>)}
      </div>}
    </div>
    {selected && <footer className="tutorial-actions">
      <span className="tutorial-progress" aria-label="진행 상황">{selectedIndex + 1} / {topics.length}</span>
      <div className="tutorial-navigation">
        <button type="button" className="secondary-button" disabled={selectedIndex === 0} onClick={() => selectTopic(topics[selectedIndex - 1].id)}>이전</button>
        <button type="button" className="primary-button" disabled={selectedIndex === topics.length - 1} onClick={() => selectTopic(topics[selectedIndex + 1].id)}>다음</button>
      </div>
    </footer>}
  </div></div>
}
