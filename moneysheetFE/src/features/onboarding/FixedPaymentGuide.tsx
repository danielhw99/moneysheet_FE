import addFixedBudgetImage from '../../assets/guides/fixed-budget-add.png'
import addedFixedBudgetImage from '../../assets/guides/fixed-budget-added.png'
import fixedPaymentImage from '../../assets/guides/daily-fixed-payment.png'

export default function FixedPaymentGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={fixedPaymentImage} alt="내역과 메모 아래에 있는 Daily 고정지출 섹션을 빨간 박스로 강조" width="1064" height="674"/></figure>
  <section aria-label="고정비 지급 기록 방법">
   <h3>실제로 낸 고정비를 기록해요.</h3>
   <p>월세나 통신비를 기본지출에 먼저 등록해 주세요. 돈을 낸 날 Daily에서 ‘지급 기록’을 눌러 항목을 골라요.</p>
   <p className="guide-budget-note">일부만 냈다면 낸 금액을 입력하세요. 남은 금액을 전부 냈다면 ‘잔액 모두 입력’을 눌러 저장하세요.</p>
  </section>
  <section className="guide-fixed-budget-example" aria-label="고정비 목록에 추가하는 예시">
   <h3>인터넷 요금을 고정비에 추가해요.</h3>
   <p>Monthly의 기본지출에서 ‘고정비 추가’를 눌러 인터넷 요금 35,000원을 입력하고 저장해요.</p>
   <figure><img src={addFixedBudgetImage} alt="고정지출 예산 추가 화면에 인터넷 요금과 35,000원을 입력한 모습" width="1064" height="802"/></figure>
   <figure><img src={addedFixedBudgetImage} alt="고정비 목록에 인터넷 요금이 잔여 35,000원으로 추가된 모습" width="500" height="134"/><figcaption>저장하면 고정비 목록에 표시돼요.</figcaption></figure>
  </section>
 </div>
}
