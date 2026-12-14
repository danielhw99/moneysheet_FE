import inputImage from '../../assets/guides/daily-balance-input.png'
import balanceImage from '../../assets/guides/daily-balance.png'

export default function DailyBalanceGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={balanceImage} alt="Daily 예시 화면에서 계산 잔액과 실제 잔액 입력 영역을 빨간 네모로 강조" width="1064" height="520"/></figure>
  <section aria-label="계산 잔액 사용 방법">
   <h3>Main 계좌의 예상 잔액이에요</h3>
   <p>예상 잔액과 내 Main 계좌에 잔금을 비교하고 기록할 수 있습니다.</p>
  </section>
  <figure className="guide-balance-input-callout"><img src={inputImage} alt="체크카드 계좌 잔액의 미입력 아래 빨간 밑줄과 화살표로 여기에 기록 가능해요라고 안내" width="1032" height="276"/></figure>
 </div>
}
