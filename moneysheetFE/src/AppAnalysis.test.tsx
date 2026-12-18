import { selectChoice } from './test/selectChoice'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from './App'
import { ApiError, httpClient } from './api/httpClient'
import { financeResponse, profile, today, monthly } from './test/financeFixtures'
import type { AuthApi } from './features/auth/authApi'
afterEach(()=>vi.unstubAllGlobals())
it('opens Monthly analysis, keeps Monthly selected, and does not enter setup for a draft month',async()=>{
 const m=today.slice(0,7),prior='2026-01',requests:string[]=[]
 httpClient.invalidateCsrf()
 vi.stubGlobal('fetch',vi.fn(async(url:RequestInfo|URL)=>{
  const path=String(url);requests.push(path)
  if(path.endsWith('/analysis/months'))return new Response(JSON.stringify({items:[{month:m,status:'ready'},{month:prior,status:'draft'}]}))
  if(path.endsWith('/analysis'))return new Response(JSON.stringify({month:m,budgetSummary:monthly(m),paymentUsage:{transactionExpense:0,fixedPaid:0,total:0,rows:[]}}))
  if(path.includes(prior)&&path.endsWith('/budget'))return new Response(JSON.stringify({code:'BUDGET_NOT_READY',message:'월 예산 설정을 먼저 완료해주세요.'}),{status:409})
  return financeResponse(url)
 }))
 const auth:AuthApi={requestEmailVerification:vi.fn(),confirmEmailVerification:vi.fn(),me:vi.fn().mockResolvedValue(profile),login:vi.fn(),signup:vi.fn(),logoutAll:vi.fn().mockResolvedValue(undefined),logout:vi.fn(),uploadAvatar:vi.fn(),deleteAvatar:vi.fn(),updateProfile:vi.fn(),changePassword:vi.fn(),deleteAccount:vi.fn(),resetCsrf:vi.fn(),restoreSession:vi.fn().mockRejectedValue(new ApiError(401,'UNAUTHENTICATED','expired')),onUnauthorized:vi.fn(()=>()=>{})}
 render(<App authApi={auth}/>);await screen.findByRole('navigation',{name:'하단 메뉴'})
 fireEvent.click(screen.getByRole('button',{name:'Monthly'}))
 fireEvent.click(await screen.findByRole('button',{name:/월별 분석/}))
 expect(await screen.findByText('실제 결제수단 사용액')).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'Monthly'})).toHaveAttribute('aria-current','page')
 selectChoice(screen.getByLabelText('분석 월'), prior)
 expect(await screen.findByText('이 월의 예산 설정을 먼저 완료해 주세요.')).toBeInTheDocument()
 await waitFor(()=>expect(requests.some(path=>path.includes(prior)&&path.endsWith('/budget'))).toBe(true))
 await act(async()=>{})
 expect(screen.queryByText('월 예산 준비')).not.toBeInTheDocument()
 expect(requests.some(path=>path.includes('budget-preparation')||path.includes(prior+'/analysis'))).toBe(false)
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(await screen.findByRole('heading',{name:'자금 현황'})).toBeInTheDocument()
 expect(screen.getByRole('button',{name:'Monthly'})).toHaveAttribute('aria-current','page')
})
