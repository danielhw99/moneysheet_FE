import freeImage from '../../assets/guides/daily-free.png'

export default function DailyFreeGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={freeImage} alt="Daily 예시 화면에서 오늘 여유비 영역을 빨간 네모로 강조" width="1064" height="430"/></figure>
  <section aria-label="오늘 여유비 사용 방법">
   <h3>여유비를 통해 소비 상태를 파악하세요.</h3>
   <p>여유비는 오늘 생활 예산을 기반으로 계산합니다. 여유비가 적으면 과소비 상태를 의미해요. 여유비를 늘려보세요.</p>
  </section>
  <div className="guide-free-equation" role="img" aria-label="오늘 생활 예산 11,000원 - 커피 2,000원 ⇒ 여유비 9,000원">
   <div className="guide-free-equation-row" aria-hidden="true">
    <div><span>오늘 생활 예산</span><strong>11,000원</strong></div>
    <b>−</b>
    <div><svg width="26" height="26" viewBox="0 0 32 32" fill="none"><path d="M7 11h17v10a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7V11Z" fill="#d9b990" stroke="#72553c" strokeWidth="1.5"/><path d="M24 13h2a4 4 0 0 1 0 8h-2M12 3v4M18 3v4" stroke="#72553c" strokeWidth="1.5" strokeLinecap="round"/></svg><span>커피</span><strong>2,000원</strong></div>
   </div>
   <div className="guide-free-equation-result" aria-hidden="true"><span>↓</span><span>여유비</span><strong>9,000원</strong></div>
  </div>
 </div>
}
