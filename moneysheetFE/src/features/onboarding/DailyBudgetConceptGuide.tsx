import freeImage from '../../assets/guides/daily-free.png'
import budgetImage from '../../assets/guides/daily-budget.png'
import DailyBudgetExample from './DailyBudgetExample'

export default function DailyBudgetConceptGuide({ kind }: { kind: 'free' | 'budget' }) {
 return <div className="guide-daily-balance guide-daily-concept">
  <figure><img src={kind === 'free' ? freeImage : budgetImage} alt={kind === 'free' ? 'Daily 예시 화면에서 오늘 여유비 영역을 빨간 네모로 강조' : 'Daily 예시 화면에서 오늘 생활예산 11,000원을 빨간 네모로 강조'} width="1064" height="430"/></figure>
  <div className="guide-daily-concept-copy">
   {/* Both explanations reserve the same space, so the screenshot stays still. */}
   <section aria-label="오늘 여유비 사용 방법" aria-hidden={kind !== 'free'} inert={kind !== 'free'}>
    <h3>여유비를 통해 소비 상태를 파악하세요.</h3>
    <p>여유비는 오늘 생활 예산을 기반으로 계산합니다. 여유비가 적으면 과소비 상태를 의미해요. 여유비를 늘려보세요.</p>
   </section>
   <section aria-label="오늘 예산 사용 방법" aria-hidden={kind !== 'budget'} inert={kind !== 'budget'}>
    <p>주중, 토요일, 일요일 하루 생활 예산을 보여줍니다.</p>
    <p className="guide-budget-note">생활 예산을 미리 Main에 입금 해두어, 내가 정해둔 소비량으로 여유비를 계산합니다.</p>
   </section>
  </div>
  <DailyBudgetExample kind={kind}/>
 </div>
}
