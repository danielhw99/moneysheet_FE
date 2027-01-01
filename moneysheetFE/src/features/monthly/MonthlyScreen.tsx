import type { CSSProperties } from 'react'
import { currentMonth } from '../../utils/date'
import type { Screen } from '../../types/navigation'
import { useDataQuery } from '../../data/useDataQuery'
import QueryStatus from '../../components/QueryStatus'
import { won } from '../../utils/money'
import Icon from '../../components/Icon'
import BottomNav from '../../components/BottomNav'
import { useDesktopLayout } from '../../hooks/useDesktopLayout'
import { HomeMonthHeader } from '../home/HomeScreen'
import ExpenseComposition from './ExpenseComposition'

const monthlySections = [
  { title: '기본지출', desc: '고정지출 + 생활 예산', target: 'basic' as Screen },
  { title: '그 외 지출', desc: '고정비와 생활 예산 외 지출', target: 'extra' as Screen },
  { title: '수입', desc: '이번 달 수동 입력', target: 'income' as Screen },
]

export default function Monthly({ go, month, changeMonth, showNavigation = true }: { go: (s: Screen) => void; month: string; showNavigation?: boolean; changeMonth: (offset: number) => void }) {
  const query = useDataQuery(`monthly:${month}`, api => api.getMonthly(month))
  const budgetQuery = useDataQuery(`monthly-livingBudget:${month}`, api => api.getBudget(month))
  const data = query.data
  const desktop = useDesktopLayout()
  const { basicTotal = 0, totalExpense = 0, net = 0, income = 0, extra = 0 } = data ?? {}
  const comparison = (amount: number): CSSProperties => ({
    '--share': `${100 * amount / Math.max(income, totalExpense, 1)}%`,
  } as CSSProperties)
  return (
    <main className="app-shell">
      <section className="screen-content monthly-content">
        {desktop ? <header className="report-heading">
          <h1>Monthly</h1>
          <HomeMonthHeader month={month} changeMonth={changeMonth}/>
          <button className="report-link" onClick={() => go('analysis')}>월별 분석 <Icon name="chevron" size={17}/></button>
        </header> : <div className="month-head monthly-head">
          <button className="icon-button" aria-label="이전 달" onClick={() => changeMonth(-1)}><Icon name="back" /></button>
          <strong className="month-picker">{month.slice(0, 4)}년 {Number(month.slice(5))}월</strong>
          <button className="icon-button flip" aria-label="다음 달" disabled={month >= currentMonth()} onClick={() => changeMonth(1)}><Icon name="back" /></button>
        </div>}
        <QueryStatus {...query} quietLoading />
        <QueryStatus loading={false} error={budgetQuery.error} retry={budgetQuery.retry} />
        <div className="monthly-list">
          {desktop && <h2>월간 장부</h2>}
          {monthlySections.map((item) => (
            <button className="monthly-card" key={item.title} onClick={() => go(item.target)}>
              <span className={`section-icon ${item.title === '수입' ? 'income' : item.title === '그 외 지출' ? 'extra' : ''}`}><Icon name={item.title === '기본지출' ? 'wallet' : item.title === '수입' ? 'plus' : 'monthly'} size={19} /></span>
              <span className="monthly-copy"><b>{item.title}</b><small>{item.target==='basic'
                ? budgetQuery.loading ? '생활 예산 설정 확인 중…' : budgetQuery.error ? '생활 예산 설정 확인 실패' : !budgetQuery.data ? '생활 예산 설정 확인 전' : item.desc
                : item.desc}</small></span>
              <strong className={item.target === 'income' ? 'amount-income' : 'amount-expense'}>{query.loading ? '집계 중' : query.error ? '집계 실패' : data ? `${won(item.target === 'basic' ? basicTotal : item.target === 'income' ? income : extra)}원` : '—'}</strong><Icon name="chevron" size={17} />
            </button>
          ))}
        </div>
        {data && <section className="status-card">
          <div className="status-title"><span>{desktop ? '월 현황' : '이번 달 현황'}</span><small>예산 기준</small></div>
          <dl>
            <div className="monthly-comparison" style={comparison(income)}><dt>총수입</dt><dd className="amount-income">{won(income)}원</dd></div>
            <div className="monthly-comparison" style={comparison(totalExpense)}><dt>총지출</dt><dd className="amount-expense">{won(totalExpense)}원</dd></div>
            <div className="net"><dt>순증감</dt><dd>{net >= 0 ? '+' : '-'}{won(Math.abs(net))}원</dd></div>
          </dl>
          <p>순증감은 월 수입에서 총지출을 뺀 금액이에요.</p>
        </section>}
        {desktop ? data && <ExpenseComposition data={data}/> :
          <button type="button" className="monthly-card monthly-analysis-entry" onClick={()=>go('analysis')}><span className="section-icon"><Icon name="monthly"/></span><span className="monthly-copy"><b>월별 분석</b><small>월 현황 · 내역 · 고정비</small></span><Icon name="chevron" size={17}/></button>}
      </section>
      {showNavigation && <BottomNav screen="monthly" go={go} />}
    </main>
  )
}
