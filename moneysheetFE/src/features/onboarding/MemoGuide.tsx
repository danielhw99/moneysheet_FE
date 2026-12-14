import memoImage from '../../assets/guides/daily-memo.png'
import memoBefore from '../../assets/guides/memo-before-completion.png'
import memoAfter from '../../assets/guides/memo-after-completion.png'

export default function MemoGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={memoImage} alt="친구 식사비 정산 10,000원이 적힌 Daily 메모 섹션 전체를 빨간 네모로 강조" width="1064" height="686"/></figure>
  <section aria-label="친구 정산 메모 사용 방법">
   <h3>들어오지 않은 정산금을 메모해요.</h3>
   <p>정산 받아야할 10,000원을 잊기 전 메모에 적어두세요.</p>
   <p className="guide-budget-note">메모는 여유비에 반영되지 않습니다. 정산 받았다면 체크박스를 클릭하여 해제할 수 있습니다.</p>
  </section>
  <div className="guide-memo-completion">
   <figure>
    <img src={memoBefore} alt="친구 식사비 정산 메모 왼쪽의 체크박스를 빨간 테두리로 강조" width="500" height="204"/>
    <figcaption>체크박스 누르기</figcaption>
   </figure>
   <span aria-hidden="true">→</span>
   <figure>
    <img src={memoAfter} alt="정산 메모가 사라지고 미완료 메모가 없습니다라고 표시된 화면" width="500" height="204"/>
    <figcaption>정산 완료</figcaption>
   </figure>
  </div>
 </div>
}
