import paymentItemImage from '../../assets/guides/fixed-payment-item.png'
import paymentAmountImage from '../../assets/guides/fixed-payment-amount.png'
import fixedPaymentImage from '../../assets/guides/daily-fixed-payment.png'

export default function FixedPaymentGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={fixedPaymentImage} alt="내역과 메모 아래에 있는 Daily 고정지출 섹션을 빨간 박스로 강조" width="1064" height="674"/></figure>
  <section aria-label="고정비 지급 기록 방법">
   <h3>등록한 고정비 지출 기록</h3>
   <p>고정비를 등록했나요? 등록된 고정비가 지출됐다면 기록하세요.</p>
  </section>
  <div className="guide-fixed-payment-examples">
   <figure>
    <img src={paymentItemImage} alt="고정지출 예산 항목 선택 목록에서 월세를 빨간 테두리로 강조" width="712" height="544"/>
    <figcaption>1. 고정비 항목을 선택하세요.</figcaption>
   </figure>
   <figure>
    <img src={paymentAmountImage} alt="지급 기록 화면의 이번 지급액과 잔액 모두 입력 버튼을 빨간 테두리로 강조" width="780" height="300"/>
    <figcaption>2. 낸 금액을 입력하거나 ‘잔액 모두 입력’을 선택하세요.</figcaption>
   </figure>
  </div>
 </div>
}
