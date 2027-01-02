import { Component, Suspense, lazy, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import FeedbackDialog from './FeedbackDialog'
import LoadingStatus from './LoadingStatus'

class FeatureError extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
 state = { failed: false }
 static getDerivedStateFromError() { return { failed: true } }
 render() { return this.state.failed ? this.props.fallback : this.props.children }
}

// Share successful/pending loads. Replace only rejected loads, including for later visits.
export function deferredFeature<P extends object>(load: () => Promise<{ default: ComponentType<P> }>, label: string) {
 function createFeature(): LazyExoticComponent<ComponentType<P>> {
  return lazy(async () => {
   try { return await load() }
   catch (error) { cachedFeature = createFeature(); throw error }
  })
 }
 let cachedFeature = createFeature()
 return function DeferredFeature({ featureProps, onCancel, modal = false }: { featureProps: P; onCancel: () => void; modal?: boolean }) {
  const [attempt, setAttempt] = useState(0)
  const [Feature, setFeature] = useState(() => cachedFeature)
  const status = (failed: boolean) => {
   const title = failed ? `${label} 화면을 불러오지 못했어요` : `${label} 불러오는 중…`
   const description = failed ? '연결을 확인하고 다시 시도해 주세요. 계속 실패하면 새로고침으로 최신 화면을 불러올 수 있어요.' : '잠시만 기다려 주세요.'
   const retry = failed && <button type="button" className="secondary-button" onClick={() => { setFeature(() => cachedFeature); setAttempt(value => value + 1) }}>다시 시도</button>
   const reload = failed && <button type="button" className="secondary-button" onClick={() => window.location.reload()}>새로고침</button>
   return modal ? <FeedbackDialog open mode="alert" title={title} description={description} confirmLabel="닫기" onClose={onCancel}>{retry}{reload}</FeedbackDialog>
    : <section className="workspace-status" aria-label={label}>
      {failed ? <p role="alert">{title}</p> : <LoadingStatus>{title}</LoadingStatus>}
      <p>{description}</p>{retry}{reload}<button type="button" className="secondary-button" data-back-navigation onClick={onCancel}>돌아가기</button>
     </section>
  }
  const content = <FeatureError key={attempt} fallback={status(true)}><Suspense fallback={status(false)}><Feature {...featureProps}/></Suspense></FeatureError>
  return modal ? content : <div className="deferred-feature">{content}</div>
 }
}
