import { useId, useState } from 'react'
import type { Screen } from '../../types/navigation'
import type { Direction } from '../../data/models'
import type { FixedGrouping, TransactionGrouping } from '../../data/analysisModels'
import { useDataQuery } from '../../data/useDataQuery'
import { useDataAccess } from '../../data/DataProvider'
import Header from '../../components/Header'
import Icon from '../../components/Icon'
import { useDesktopLayout } from '../../hooks/useDesktopLayout'
import ExpenseComposition from '../monthly/ExpenseComposition'
import AppSelect from '../../components/AppSelect'
import QueryStatus from '../../components/QueryStatus'
import { won } from '../../utils/money'
import AnalysisChart, { ChartToggle, type ChartMode } from './AnalysisChart'
import AnalysisBreakdownList from './AnalysisBreakdownList'
import AnalysisHelp from './AnalysisHelp'
import './analysis.css'

type Tab = 'overview' | 'transactions' | 'fixed'

function GroupFilter<T extends string>({ label, options, value, change, disabled }: {
 label: string
 options: [T, string][]
 value: T
 change: (group: T) => void
 disabled: boolean
}) {
 const desktop = useDesktopLayout()
 return <div className="analysis-filter"><span>분석 기준</span>
  {desktop ? <div role="group" aria-label={label} className="report-options">
   {options.map(([key, name]) => <button type="button" key={key} disabled={disabled} aria-pressed={key === value} onClick={() => change(key)}>{name}</button>)}
  </div> : <AppSelect aria-label={label} value={value} disabled={disabled} onValueChange={key => {
   const option = options.find(([id]) => id === key)
   if (option) change(option[0])
  }}>
   {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
  </AppSelect>}
 </div>
}
const tabs: {id:Tab;label:string}[]=[{id:'overview',label:'월 현황'},{id:'transactions',label:'내역'},{id:'fixed',label:'고정비'}]
export default function MonthlyAnalysisScreen({ month, changeMonth, go }: { month: string; changeMonth: (month: string) => void; go: (screen: Screen) => void }) {
 const [tab,setTab]=useState<Tab>('overview'),[direction,setDirection]=useState<Direction>('expense')
 const [groupBy,setGroupBy]=useState<TransactionGrouping>('category'),[fixedGroup,setFixedGroup]=useState<FixedGrouping>('budgetItem')
 const [transactionChart,setTransactionChart]=useState<ChartMode>('pie'),[fixedChart,setFixedChart]=useState<ChartMode>('pie')
 const {pending}=useDataAccess(),id=useId()
 const months=useDataQuery('analysis:months',api=>api.getAnalysisMonths())
 const desktop=useDesktopLayout()
 const available=!months.loading&&!months.error?months.data??[]:[],selected=available.find(row=>row.month===month)
 const previous=available.find(row=>row.month<month)
 const next=[...available].reverse().find(row=>row.month>month)
 return <main className="detail-shell analysis-screen">
  <Header title="월별 분석" onBack={()=>go('monthly')}/>
  <div className="analysis-content">
   <div className="analysis-month-controls">
    {desktop && <button className="icon-button" aria-label="이전 분석 월" disabled={pending || !previous} onClick={()=>previous && changeMonth(previous.month)}><Icon name="back"/></button>}
    <AppSelect aria-label="분석 월" value={selected?.month??''} disabled={pending||!available.length} onValueChange={value=>{if(available.some(item=>item.month===value))changeMonth(value)}}>
     {!selected&&<option value="" disabled>{month.slice(0,4)}년 {Number(month.slice(5))}월</option>}
     {available.map(row=><option key={row.month} value={row.month}>{row.month.slice(0,4)}년 {Number(row.month.slice(5))}월{row.status==='draft'?' · 예산 준비 중':''}</option>)}
    </AppSelect>
    {desktop && <button className="icon-button flip" aria-label="다음 분석 월" disabled={pending || !next} onClick={()=>next && changeMonth(next.month)}><Icon name="back"/></button>}
   </div>
   <QueryStatus {...months}/>
   {!!months.data&&!months.loading&&!months.error&&(!available.length?<p className="analysis-empty">아직 생성된 월이 없어요.</p>:!selected?<p className="analysis-empty">선택한 월은 생성된 월 목록에 없어요.</p>:selected.status==='draft'?<p className="analysis-empty">이 월의 예산 설정을 먼저 완료해 주세요.</p>:<>
    <div className="analysis-tabs" role="tablist" aria-label="분석 화면">{tabs.map(item=><button type="button" role="tab" key={item.id} id={`${id}-${item.id}`} aria-controls={`${id}-panel`} aria-selected={tab===item.id} disabled={pending} onClick={()=>setTab(item.id)}>{item.label}</button>)}</div>
    <section role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`}>
     {tab==='overview'?<Overview month={month}/>:tab==='transactions'?<Transactions month={month} direction={direction} setDirection={setDirection} groupBy={groupBy} setGroupBy={setGroupBy} mode={transactionChart} setMode={setTransactionChart}/>:<FixedPayments month={month} groupBy={fixedGroup} setGroupBy={setFixedGroup} mode={fixedChart} setMode={setFixedChart}/>}
    </section>
   </>)}
  </div>
 </main>
}
function Overview({month}:{month:string}) {
 const desktop=useDesktopLayout()
 const query=useDataQuery(`analysis:overview:${month}`,api=>api.getMonthAnalysis(month)),data=!query.loading&&!query.error?query.data:undefined
 return <><QueryStatus {...query}/>{data&&<>
  <section className="analysis-card"><h2>예산 기준 월 현황</h2>
   <dl className="analysis-totals">
    <div><dt>총수입</dt><dd className="amount-income">{won(data.budgetSummary.income)}원</dd></div>
    <div><dt><AnalysisHelp term="총지출">총지출은 고정비·생활 예산과 그 외 지출을 합한 금액이에요.</AnalysisHelp></dt><dd className="amount-expense">{won(data.budgetSummary.totalExpense)}원</dd></div>
    <div className="analysis-net"><dt>순증감</dt><dd>{data.budgetSummary.net>0?'+':''}{won(data.budgetSummary.net)}원</dd></div>
   </dl>{desktop ? <ExpenseComposition data={data.budgetSummary}/> : <dl className="analysis-totals analysis-composition">
    <div><dt>고정비 예산</dt><dd>{won(data.budgetSummary.fixedBudget)}원</dd></div>
    <div><dt>생활 예산</dt><dd>{won(data.budgetSummary.livingBudgetAmount)}원</dd></div>
    <div><dt>그 외 지출</dt><dd>{won(data.budgetSummary.extra)}원</dd></div>
   </dl>}
  </section>
  <section className="analysis-card"><h2><AnalysisHelp term="실제 결제수단 사용액">내역 지출과 고정비 지급만 합산해요. 입금·메모·Monthly 수입과 그 외 지출은 포함하지 않아요.</AnalysisHelp></h2><dl className="analysis-totals">
   <div><dt>내역 지출</dt><dd>{won(data.paymentUsage.transactionExpense)}원</dd></div>
   <div><dt>고정비 지급</dt><dd>{won(data.paymentUsage.fixedPaid)}원</dd></div>
   <div className="analysis-net"><dt>실제 사용 합계</dt><dd className="amount-expense">{won(data.paymentUsage.total)}원</dd></div>
  </dl>
  {desktop && <p className="usage-note">내역 지출과 고정비 지급만 합산합니다. 입금·메모·Monthly 수입과 그 외 지출은 제외합니다.</p>}
  <AnalysisBreakdownList rows={data.paymentUsage.rows} total={data.paymentUsage.total}/></section>
 </>}</>
}
function Transactions({month,direction,setDirection,groupBy,setGroupBy,mode,setMode}:{month:string;direction:Direction;setDirection:(direction:Direction)=>void;groupBy:TransactionGrouping;setGroupBy:(group:TransactionGrouping)=>void;mode:ChartMode;setMode:(mode:ChartMode)=>void}) {
 const {pending}=useDataAccess(),query=useDataQuery(`analysis:transactions:${month}:${direction}:${groupBy}`,api=>api.getTransactionAnalysis(month,direction,groupBy))
 const data=!query.loading&&!query.error?query.data:undefined
 return <>
  <div className="segment direction-segment analysis-direction" data-selected={direction} role="group" aria-label="분석 입출금 구분">
   <button type="button" className={direction==='expense'?'active':''} aria-pressed={direction==='expense'} disabled={pending} onClick={()=>setDirection('expense')}>지출</button>
   <button type="button" className={direction==='income'?'active':''} aria-pressed={direction==='income'} disabled={pending} onClick={()=>setDirection('income')}>입금</button>
  </div>
  <GroupFilter<TransactionGrouping> label="내역 분석 기준" value={groupBy} disabled={pending} change={setGroupBy}
   options={[['category', direction==='income'?'입금 카테고리별':'카테고리별'], ['paymentMethod', direction==='income'?'입금 방법별':'결제수단별']]}/>
  <QueryStatus {...query}/>{data&&<section className="analysis-card"><div className="analysis-chart-heading"><h2>{direction==='income'?'입금':'지출'} 합계 <span className={direction==='income'?'amount-income':'amount-expense'}>{won(data.total)}원</span></h2><ChartToggle mode={mode} change={setMode}/></div>
   <AnalysisChart rows={data.rows} total={data.total} mode={mode} label={direction==='income'?'입금 금액':'사용 금액'}/><AnalysisBreakdownList rows={data.rows} total={data.total}/>
  </section>}
 </>
}
function FixedPayments({month,groupBy,setGroupBy,mode,setMode}:{month:string;groupBy:FixedGrouping;setGroupBy:(group:FixedGrouping)=>void;mode:ChartMode;setMode:(mode:ChartMode)=>void}) {
 const {pending}=useDataAccess(),query=useDataQuery(`analysis:fixed:${month}:${groupBy}`,api=>api.getFixedAnalysis(month,groupBy))
 const data=!query.loading&&!query.error?query.data:undefined
 return <>
  <GroupFilter<FixedGrouping> label="고정비 분석 기준" value={groupBy} disabled={pending} change={setGroupBy}
   options={[['budgetItem','항목별'],['paymentMethod','결제수단별']]}/>
  <QueryStatus {...query}/>{data&&<section className="analysis-card"><dl className="analysis-totals">
   <div><dt>고정비 예산</dt><dd>{won(data.budgetTotal)}원</dd></div><div><dt>실제 지급액</dt><dd className="amount-expense">{won(data.paidTotal)}원</dd></div><div className="analysis-net"><dt>고정비 잔액</dt><dd>{won(data.remainingTotal)}원</dd></div>
  </dl><div className="analysis-chart-heading"><h2>{groupBy==='budgetItem'?'항목별 지급액':'결제수단별 지급액'}</h2><ChartToggle mode={mode} change={setMode}/></div>
  <AnalysisChart rows={data.rows} total={data.paidTotal} mode={mode} label="사용 금액"/><AnalysisBreakdownList rows={data.rows} total={data.paidTotal}/>
  </section>}
 </>
}
