import balanceImage from '../../assets/guides/daily-balance.png'

export default function DailyBalanceGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={balanceImage} alt="Daily 예시 화면에서 계산 잔액과 실제 잔액 입력 영역을 빨간 네모로 강조" width="1064" height="520"/><figcaption>Daily · 예시 화면</figcaption></figure>
  <section aria-label="계산 잔액 사용 방법">
   <h3>Main 계좌의 예상 잔액이에요</h3>
   <p>예산과 기록을 바탕으로 계산한 잔액을 은행 앱의 실제 잔액과 비교해 보세요.</p>
   <div className="guide-balance-steps"><span>잠금 해제</span><span aria-hidden="true">→</span><span>실제 잔액 입력</span><span aria-hidden="true">→</span><span>다시 잠금</span></div>
   <p className="guide-balance-note">실제 잔액을 입력해도 계산 잔액은 바뀌지 않아요.</p>
  </section>
 </div>
}
