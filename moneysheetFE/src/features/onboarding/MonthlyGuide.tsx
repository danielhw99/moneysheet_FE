import monthlyImage from '../../assets/guides/monthly-overview.png'
import basicImage from '../../assets/guides/monthly-basic.png'
import extraImage from '../../assets/guides/monthly-extra.png'
import incomeImage from '../../assets/guides/monthly-income.png'

const guideImages = {
 overview: { src: monthlyImage, alt: 'Monthly 예시 화면에서 지출, 수입과 이번 달 현황 강조' },
 basic: { src: basicImage, alt: 'Monthly 예시 화면에서 기본지출 카드 강조' },
 extra: { src: extraImage, alt: 'Monthly 예시 화면에서 그 외 지출 카드 강조' },
 income: { src: incomeImage, alt: 'Monthly 예시 화면에서 수입 카드 강조' },
}

export default function MonthlyGuide({ kind }: { kind: keyof typeof guideImages }) {
 const { src, alt } = guideImages[kind]
 return <div className="guide-daily-balance guide-monthly">
  <figure><img src={src} alt={alt} width="780" height="1310"/></figure>
  <div className="guide-monthly-copy">
  <section aria-label="Monthly 사용 방법" aria-hidden={kind !== 'overview'} inert={kind !== 'overview'}>
   <h3>한 달 예산과 수입을 한눈에 봐요</h3>
   <p><strong>기본지출</strong>에서 고정비와 식비 예산을 확인하고, <strong>그 외 지출</strong>과 <strong>수입</strong>에서 이번 달 항목을 기록해요.</p>
   <p className="guide-budget-note"><strong>이번 달 현황</strong>에서 총수입·총지출·순증감을 확인해요. 위쪽 화살표로 지난달도 볼 수 있어요.</p>
  </section>
  <section aria-label="기본지출 사용 방법" aria-hidden={kind !== 'basic'} inert={kind !== 'basic'}>
   <h3>기본지출에서 고정비와 생활예산 관리</h3>
   <p>기본지출에서 고정비를 등록하고 하루 생활 예산비를 관리할 수 있습니다.</p>
  </section>
  <section aria-label="그 외 지출 사용 방법" aria-hidden={kind !== 'extra'} inert={kind !== 'extra'}>
   <h3>정해둔 예산 외에서 쓴 돈을 기록해요</h3>
   <p>생활 예산 외에 쓴 돈은 그 외 지출에 기록해주면 총지출에 반영됩니다.</p>
  </section>
  <section aria-label="수입 사용 방법" aria-hidden={kind !== 'income'} inert={kind !== 'income'}>
   <h3>이번 달에 들어온 돈을 기록해요</h3>
   <p><strong>수입</strong>에서 <strong>수입 추가</strong>를 눌러 월급이나 부수입을 기록해요.</p>
   <p className="guide-budget-note">저장한 금액은 이번 달 <strong>총수입</strong>과 <strong>순증감</strong>에 반영돼요.</p>
  </section>
  </div>
 </div>
}
