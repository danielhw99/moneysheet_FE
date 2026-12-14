import fixedPaymentImage from '../../assets/guides/daily-fixed-payment.png'

export default function FixedPaymentGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={fixedPaymentImage} alt="내역과 메모 아래에 있는 Daily 고정지출 섹션을 빨간 박스로 강조" width="1064" height="674"/></figure>
  <section aria-label="고정비 지급 기록 방법">
   <h3>등록한 고정비 지출 기록</h3>
   <p>고정비를 등록했나요? 등록된 고정비가 지출됐다면 기록하세요.</p>
   <p className="guide-balance-note"><span aria-hidden="true">💡 </span>돈을 낸 날 Daily에서 ‘지급 기록’을 눌러 항목을 골라요. 낸 금액을 입력하거나 ‘잔액 모두 입력’을 눌러 저장하세요.</p>
  </section>
 </div>
}
