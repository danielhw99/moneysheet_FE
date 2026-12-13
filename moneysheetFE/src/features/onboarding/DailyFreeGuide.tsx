import freeImage from '../../assets/guides/daily-free.png'

export default function DailyFreeGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={freeImage} alt="Daily 예시 화면에서 오늘 여유비 영역을 빨간 네모로 강조" width="1064" height="430"/></figure>
  <section aria-label="오늘 여유비 사용 방법">
   <h3>오늘 사용할 수 있는 예산이에요</h3>
   <p>어제 남은 여유비에 오늘 예산을 더하고, 오늘의 입출금 내역을 반영해요.</p>
   <p className="guide-free-note">남은 여유비는 같은 달의 다음 날로 이어져요.</p>
  </section>
 </div>
}
