import type { MonthlySummary } from '../../data/MoneySheetDataAccess'
import { won } from '../../utils/money'

export default function ExpenseComposition({ data }: { data: MonthlySummary }) {
  const parts = [
    { name: '고정비 예산', amount: data.fixedBudget, color: 'var(--primary-dark)' },
    { name: '생활 예산', amount: data.livingBudgetAmount, color: 'var(--amount-expense)' },
    { name: '그 외 지출', amount: data.extra, color: 'var(--amount-income)' },
  ]
  const percent = (amount: number) => data.totalExpense ? amount / data.totalExpense * 100 : 0
  return <section className="expense-mix">
    <h2>총지출 구성</h2>
    <div className="mix-bar" aria-hidden="true">
      {parts.map(part => <span key={part.name} style={{ background: part.color, width: percent(part.amount) + '%' }}/>)}
    </div>
    <dl>
      {parts.map(part => <div key={part.name}>
        <dt><span style={{ background: part.color }}/>{part.name}</dt>
        <dd><small>{percent(part.amount).toFixed(1)}%</small>{won(part.amount)}원</dd>
      </div>)}
    </dl>
  </section>
}
