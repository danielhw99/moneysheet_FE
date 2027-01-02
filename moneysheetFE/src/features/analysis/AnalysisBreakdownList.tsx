import type { AnalysisGroup, FixedAnalysisRow } from '../../data/analysisModels'
import { won } from '../../utils/money'
import { chartColor } from './AnalysisChart'
export default function AnalysisBreakdownList({ rows, total }: { rows: readonly (AnalysisGroup | FixedAnalysisRow)[]; total: number }) {
 if(!rows.length)return <p className="analysis-empty">해당 조건의 기록이 없어요.</p>
 return <ul className="analysis-breakdown">{rows.map((row,index)=><li key={row.id??'null'} style={{'--portion': (total ? row.amount / total * 100 : 0) + '%', '--series': chartColor(index)} as React.CSSProperties}>
  <span className="analysis-marker" style={{background:chartColor(index)}} aria-hidden="true"/>
  <div className="analysis-row-copy"><strong>{row.name}</strong>{'budget' in row&&row.budget!==null&&<small>예산 {won(row.budget)}원 · 잔액 {won(row.remaining!)}원</small>}</div>
  <div className="analysis-row-value"><b>{won(row.amount)}원</b><small>{total===0?'0.0':(row.amount/total*100).toFixed(1)}%</small></div>
 </li>)}</ul>
}
