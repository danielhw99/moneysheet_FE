import freeImage from '../../assets/guides/daily-free.png'

export default function DailyFreeGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={freeImage} alt="Daily 예시 화면에서 오늘 여유비 영역을 빨간 네모로 강조" width="1064" height="430"/></figure>
  <section aria-label="오늘 여유비 사용 방법">
   <h3>여유비를 통해 소비 상태를 파악하세요.</h3>
   <p>여유비는 오늘 생활 예산을 기반으로 계산합니다. 여유비가 적으면 과소비 상태를 의미해요. 여유비를 늘려보세요.</p>
  </section>
 </div>
}
