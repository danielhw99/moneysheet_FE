import recordImage from '../../assets/guides/daily-record-add.png'

export default function RecordAddGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={recordImage} alt="Daily 내역 섹션 오른쪽 아래의 내역 추가 버튼을 빨간 네모로 강조" width="1064" height="684"/></figure>
  <section aria-label="내역 추가 방법">
   <h3>지출과 입금을 기록해 보세요.</h3>
   <p>내역 추가를 눌러 지출 또는 입금을 선택하고, 내용과 금액을 입력해 주세요.</p>
   <p className="guide-budget-note">카테고리와 결제수단·입금 방법을 선택한 뒤 저장하면, 해당 날짜의 내역에 표시돼요.</p>
  </section>
 </div>
}
