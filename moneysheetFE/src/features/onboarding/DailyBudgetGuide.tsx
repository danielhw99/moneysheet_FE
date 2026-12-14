import budgetImage from '../../assets/guides/daily-budget.png'

export default function DailyBudgetGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={budgetImage} alt="Daily 예시 화면에서 오늘 생활예산 11,000원을 빨간 네모로 강조" width="1064" height="430"/></figure>
  <section aria-label="오늘 예산 사용 방법">
   <h3>오늘 하루 사용할 생활 예산이에요.</h3>
   <p>월~금·토요일·일요일에 정한 하루 예산을 해당 날짜에 맞춰 보여줘요.</p>
   <p className="guide-budget-note">오늘 예산은 여유비에 더해져요. 내역을 기록하면 여유비가 바뀌고, 정해 둔 오늘 예산은 그대로 유지돼요.</p>
  </section>
 </div>
}
