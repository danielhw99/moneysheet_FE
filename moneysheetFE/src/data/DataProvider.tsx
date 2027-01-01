import { createContext, useCallback, useMemo, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { MoneySheetDataAccess } from './MoneySheetDataAccess'
import Toast from '../components/Toast'
import {DataRefreshGuard} from './DataRefreshGuard'
import { ApiError } from '../api/httpClient'
import { createHttpDataAccess } from './http/createHttpDataAccess'

type AccessContext = {
  notifyRecordDeleted: () => void;
  notifyRecordSave: (success: boolean) => void;
  api: MoneySheetDataAccess; revision: number; pending: boolean;
  sharedQuery: <T>(key: string, load: () => Promise<T>) => Promise<T>;
  mutate: <T>(operation: (api: MoneySheetDataAccess) => Promise<T>) => Promise<T>;
}
const Context = createContext<AccessContext | null>(null)

export function DataProvider({ children, implementation, refreshToken = 0 }: { children: ReactNode; implementation?: MoneySheetDataAccess; refreshToken?: number }) {
  const [api] = useState(() => {
    if (implementation) return implementation
    return createHttpDataAccess()
  })
  const [recordNotice, setRecordNotice] = useState<'success' | 'failure' | 'deleted' | null>(null)
  const recordNoticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(recordNoticeTimer.current), [])
  const notifyRecordSave = useCallback((success: boolean) => {
    setRecordNotice(success ? 'success' : 'failure')
    clearTimeout(recordNoticeTimer.current)
    recordNoticeTimer.current = setTimeout(() => setRecordNotice(null), 2000)
  }, [])
  const notifyRecordDeleted = useCallback(() => {
    setRecordNotice('deleted')
    clearTimeout(recordNoticeTimer.current)
    recordNoticeTimer.current = setTimeout(() => setRecordNotice(null), 2000)
  }, [])
  const [revision, setRevision] = useState(0)
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const lastRefresh=useRef(refreshToken),refreshQueued=useRef(false),editing=useRef(new Set<symbol>()),active=useRef(true)
  useEffect(()=>{active.current=true;return()=>{active.current=false}},[])
  const flushRefresh=useCallback(()=>{
    if(!active.current||!refreshQueued.current||busy.current||editing.current.size)return
    refreshQueued.current=false;setRevision(previous=>previous+1)
  },[])
  const guardRefresh=useCallback((key:symbol,dirty:boolean)=>{
    if(dirty)editing.current.add(key);else editing.current.delete(key)
    // Cleanup/setup of the same dirty form must not briefly release protection.
    queueMicrotask(flushRefresh)
    return()=>{editing.current.delete(key);queueMicrotask(flushRefresh)}
  },[flushRefresh])
  useEffect(()=>{
    if(lastRefresh.current===refreshToken)return
    lastRefresh.current=refreshToken;refreshQueued.current=true;flushRefresh()
  },[refreshToken,flushRefresh])
  // A cache belongs to one provider (session) and one refresh revision.
  const shared = useMemo(() => new Map<string, Promise<unknown>>(), [revision])
  const sharedQuery = useCallback(<T,>(key: string, load: () => Promise<T>): Promise<T> => {
    const existing = shared.get(key)
    if (existing) return existing as Promise<T>
    const request = Promise.resolve().then(load)
    shared.set(key, request)
    void request.catch(() => { if (shared.get(key) === request) shared.delete(key) })
    return request
  }, [shared])
  const mutate = useCallback(async <T,>(operation: (api: MoneySheetDataAccess) => Promise<T>): Promise<T> => {
    if (busy.current) throw new Error('다른 저장 작업이 진행 중이에요. 잠시 후 다시 시도해 주세요.')
    busy.current = true
    setPending(true)
    try {
      const result = await operation(api)
      refreshQueued.current=false
      setRevision(previous => previous + 1)
      return result
    } finally {
      busy.current = false
      setPending(false)
      flushRefresh()
    }
  }, [api,flushRefresh])
  return <DataRefreshGuard.Provider value={guardRefresh}><Context.Provider value={{ api, revision, pending, mutate, sharedQuery, notifyRecordSave, notifyRecordDeleted }}>{children}{recordNotice && <Toast variant={recordNotice === 'failure' ? 'failure' : 'success'} message={recordNotice === 'deleted' ? '삭제 되었습니다' : recordNotice === 'success' ? '저장을 성공했습니다' : '저장을 실패했습니다'}/>}</Context.Provider></DataRefreshGuard.Provider>
}

export function useDataAccess() {
  const value = useContext(Context)
  if (!value) throw new Error('DataProvider가 필요합니다.')
  return value
}

// The current API still sends the former budget wording in validation errors.
const livingBudgetValidationMessages = new Map([
  ['식비 시작일을 확인해 주세요.', '생활 예산 시작일을 확인해 주세요.'],
  ['식비 설정을 입력해 주세요.', '생활 예산 설정을 입력해 주세요.'],
  ['주중 식비를 1원 이상 입력해 주세요.', '주중 하루 예산을 1원 이상 입력해 주세요.'],
  ['토요일 식비를 1원 이상 입력해 주세요.', '토요일 하루 예산을 1원 이상 입력해 주세요.'],
  ['일요일 식비를 1원 이상 입력해 주세요.', '일요일 하루 예산을 1원 이상 입력해 주세요.'],
])

export function errorMessage(error: unknown) {
  if (!(error instanceof Error)) return '처리하지 못했어요. 다시 시도해 주세요.'
  if (error instanceof ApiError && error.code === 'VALIDATION')
    return livingBudgetValidationMessages.get(error.message) ?? error.message
  return error.message
}
