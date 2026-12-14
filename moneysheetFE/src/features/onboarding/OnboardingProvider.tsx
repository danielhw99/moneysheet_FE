import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

type Stage = 'unseen' | 'setup' | 'overview' | 'complete' | 'tutorial' | 'done' | 'skipped'
export type CompletionOrigin = Pick<DOMRect,'left'|'top'|'width'|'height'>
type Guide = { welcomeSeen: boolean; startSetup: () => void; stage: Stage; guideOpen: boolean; beginSetup: (copied: boolean) => void; finishSetup: (detailed?: boolean, origin?: CompletionOrigin | null) => void; completionOrigin: CompletionOrigin | null; beginTutorial: () => void; skip: () => void; openGuide: () => void; openManual: () => void; manualOpen: boolean; closeGuide: (completed: boolean) => void }
const Context = createContext<Guide | null>(null)
export const useOnboarding = () => useContext(Context)
const states: readonly string[] = ['unseen', 'setup', 'overview', 'complete', 'tutorial', 'done', 'skipped']
function read(key: string): Stage {
  try { const value = localStorage.getItem(key); return value && states.includes(value) ? value as Stage : 'unseen' }
  catch { return 'unseen' }
}

// Only non-sensitive guide progress is stored here. Budget readiness remains server-owned.
function Progress({ userId, children }: { userId: string; children: ReactNode }) {
  const key = `moneysheet:onboarding:v1:${userId}`
  const [stage, setStage] = useState<Stage>(() => read(key))
  const [welcomeSeen,setWelcomeSeen]=useState(()=>{try{return localStorage.getItem(key+':welcome')==='seen'}catch{return false}})
  const startSetup=useCallback(()=>{setWelcomeSeen(true);try{localStorage.setItem(key+':welcome','seen')}catch{/* Memory state still works. */}},[key])
  const [completionOrigin,setCompletionOrigin]=useState<CompletionOrigin|null>(null)
  const beginTutorial=useCallback(()=>setStage(previous=>previous==='complete'?'tutorial':previous),[])
  const [replay, setReplay] = useState<'tutorial' | 'manual' | null>(null)
  useEffect(() => { try { localStorage.setItem(key, stage) } catch { /* The guide still works in memory. */ } }, [key, stage])
  const beginSetup = useCallback((copied: boolean) => setStage(previous => previous === 'unseen' ? copied ? 'done' : 'setup' : previous), [])
  const finishSetup = useCallback((detailed = false, origin: CompletionOrigin | null = null) => { if(detailed)setCompletionOrigin(origin);setStage(previous => detailed ? 'complete' : previous === 'setup' ? 'tutorial' : previous) }, [])
  const skip = useCallback(() => setStage('skipped'), [])
  const openGuide = useCallback(() => setReplay('tutorial'), [])
  const openManual = useCallback(() => setReplay('manual'), [])
  const closeGuide = useCallback((completed: boolean) => {
    setReplay(null)
    if (replay === 'manual') return
    setStage(previous => (previous === 'overview' || previous === 'complete' || previous === 'tutorial') ? completed ? 'done' : 'skipped' : previous)
  }, [replay])
  const value = useMemo(() => ({
    completionOrigin, beginTutorial, welcomeSeen, startSetup, stage,
    guideOpen: replay !== null || stage === 'overview' || stage === 'complete' || stage === 'tutorial',
    manualOpen: replay === 'manual', beginSetup, finishSetup, skip, openGuide, openManual, closeGuide,
  }), [completionOrigin, beginTutorial, welcomeSeen, startSetup, stage, replay, beginSetup, finishSetup, skip, openGuide, openManual, closeGuide])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function OnboardingProvider({ userId, children }: { userId: string; children: ReactNode }) {
  return <Progress key={userId} userId={userId}>{children}</Progress>
}
