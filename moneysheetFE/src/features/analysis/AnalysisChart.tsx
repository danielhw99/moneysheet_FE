import type { CSSProperties } from 'react'
import type { AnalysisGroup } from '../../data/analysisModels'
import { won } from '../../utils/money'

export type ChartMode = 'pie' | 'bar'
export const chartColor = (index: number) => ['var(--primary-dark)','var(--blue)','var(--red)','var(--secondary)','var(--green)','var(--gray)'][index % 6]
export function ChartToggle({ mode, change }: { mode: ChartMode; change: (mode: ChartMode) => void }) {
 return <button type="button" className="icon-button analysis-chart-toggle" aria-label={mode==='pie'?'막대 차트로 전환':'원형 차트로 전환'} onClick={()=>change(mode==='pie'?'bar':'pie')}>
  <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8">
   {mode==='pie'?<path d="M4 20V11h3v9m3 0V5h3v15m3 0v-8h3v8M2 20h20"/>:<><circle cx="12" cy="12" r="9"/><path d="M12 3v9h9"/></>}
  </svg>
 </button>
}
export default function AnalysisChart({ rows, total, mode, label }: { rows: readonly AnalysisGroup[]; total: number; mode: ChartMode; label: string }) {
 if(total===0)return <p className="analysis-empty">표시할 {label}이 없어요.</p>
 const used=rows.map((row,index)=>({...row,index})).filter(row=>row.amount>0)
 let offset=0
 if(mode==='bar')return <div className="analysis-bars" role="img" aria-label="막대 차트">
  {used.map(row=><div className="analysis-bar-row" key={row.id??'null'}><span>{row.name}</span><div className="analysis-bar-track"><span style={{width:`${row.amount/total*100}%`,background:chartColor(row.index)}}/></div><small>{(row.amount/total*100).toFixed(1)}%</small></div>)}
 </div>
 return <svg className="analysis-pie" viewBox="0 0 120 120" role="img" aria-label="원형 차트">
  <title>총 {won(total)}원</title>
  {used.map(row=>{const share=row.amount/total*100,start=offset;offset+=share;return <circle key={row.id??'null'} cx="60" cy="60" r="44" fill="none" stroke={chartColor(row.index)} strokeWidth="14" pathLength="100" strokeDasharray={`${share} ${100-share}`} strokeDashoffset={-start} transform="rotate(-90 60 60)"/>})}
  <text x="60" y="58" textAnchor="middle" className="analysis-pie-label">{label}</text>
  <text x="60" y="70" textAnchor="middle" className="analysis-pie-total" style={{fontVariantNumeric:'tabular-nums'} as CSSProperties}>{won(total)}원</text>
 </svg>
}
