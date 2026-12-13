import balanceImage from '../../assets/guides/daily-balance.png'

export default function DailyBalanceGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={balanceImage} alt="Daily 예시 화면에서 계산 잔액과 실제 잔액 입력 영역을 빨간 네모로 강조" width="1064" height="520"/></figure>
  <section aria-label="계산 잔액 사용 방법">
   <h3>Main 계좌의 예상 잔액이에요</h3>
   <p>예상 잔액과 내 Main 계좌에 잔금을 비교하고 기록할 수 있습니다.</p>
  </section>
 </div>
}
