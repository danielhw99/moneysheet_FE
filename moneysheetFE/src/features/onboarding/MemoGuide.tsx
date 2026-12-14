import memoImage from '../../assets/guides/daily-memo.png'
import memoBefore from '../../assets/guides/memo-before-completion.png'
import memoAfter from '../../assets/guides/memo-after-completion.png'

export default function MemoGuide() {
 return <div className="guide-daily-balance">
  <figure><img src={memoImage} alt="친구 식사비 정산 10,000원이 적힌 Daily 메모 섹션 전체를 빨간 네모로 강조" width="1064" height="684"/></figure>
  <section aria-label="친구 정산 메모 사용 방법">
   <h3>친구 정산도 메모로 관리해요.</h3>
   <p>식사비 20,000원을 대신 냈다면, 내 몫 10,000원은 내역에, 친구 몫 10,000원은 지출 메모에 적어주세요.</p>
   <p className="guide-budget-note">메모는 Main 잔액만 조정해요. 정산금을 받으면 체크해 완료하고, 내역에 입금으로 중복 기록하지 마세요.</p>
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
