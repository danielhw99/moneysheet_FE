import budgetImage from '../../assets/guides/daily-budget.png'

export default function DailyBudgetGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={budgetImage} alt="Daily 예시 화면에서 오늘 생활예산 11,000원을 빨간 네모로 강조" width="1064" height="430"/></figure>
  <section aria-label="오늘 예산 사용 방법">
   <p>주중, 토요일, 일요일 하루 생활 예산을 보여줍니다.</p>
   <p className="guide-budget-note">생활 예산을 미리 Main에 입금 해두어, 내가 정해둔 소비량으로 여유비를 계산합니다.</p>
  </section>
 </div>
}
