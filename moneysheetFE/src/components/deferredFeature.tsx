import { Component, Suspense, lazy, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import FeedbackDialog from './FeedbackDialog'
import LoadingStatus from './LoadingStatus'

class FeatureError extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
 state = { failed: false }
 static getDerivedStateFromError() { return { failed: true } }
 render() { return this.state.failed ? this.props.fallback : this.props.children }
}

// A new lazy instance allows an explicit retry. Never reload or unmount the app shell.
export function deferredFeature<P extends object>(load: () => Promise<{ default: ComponentType<P> }>, label: string) {
 return function DeferredFeature({ featureProps, onCancel, modal = false }: { featureProps: P; onCancel: () => void; modal?: boolean }) {
  const [attempt, setAttempt] = useState(0)
  const Feature = useMemo(() => lazy(load), [attempt])
  const status = (failed: boolean) => {
   const title = failed ? `${label} 화면을 불러오지 못했어요` : `${label} 불러오는 중…`
   const description = failed ? '연결을 확인하고 다시 시도해 주세요. 계속 실패하면 화면을 닫고 앱 버전 정보에서 업데이트를 확인해 주세요.' : '잠시만 기다려 주세요.'
   const retry = failed && <button type="button" className="secondary-button" onClick={() => setAttempt(value => value + 1)}>다시 시도</button>
   return modal ? <FeedbackDialog open mode="alert" title={title} description={description} confirmLabel="닫기" onClose={onCancel}>{retry}</FeedbackDialog>
    : <section className="workspace-status" aria-label={label}>
      {failed ? <p role="alert">{title}</p> : <LoadingStatus>{title}</LoadingStatus>}
      <p>{description}</p>{retry}<button type="button" className="secondary-button" onClick={onCancel}>돌아가기</button>
     </section>
  }
  return <FeatureError key={attempt} fallback={status(true)}><Suspense fallback={status(false)}><Feature {...featureProps}/></Suspense></FeatureError>
 }
}
