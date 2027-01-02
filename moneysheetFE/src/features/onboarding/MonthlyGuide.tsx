import monthlyImage from '../../assets/guides/monthly-overview.png'
import basicImage from '../../assets/guides/monthly-basic.png'
import extraImage from '../../assets/guides/monthly-extra.png'
import incomeImage from '../../assets/guides/monthly-income.png'
import statusImage from '../../assets/guides/monthly-status.png'
import analysisImage from '../../assets/guides/monthly-analysis.png'

const guideImages = {
 overview: { src: monthlyImage, alt: 'Monthly 예시 화면에서 지출, 수입과 이번 달 현황 강조' },
 basic: { src: basicImage, alt: 'Monthly 예시 화면에서 기본지출 카드 강조' },
 extra: { src: extraImage, alt: 'Monthly 예시 화면에서 그 외 지출 카드 강조' },
 income: { src: incomeImage, alt: 'Monthly 예시 화면에서 수입 카드 강조' },
 status: { src: statusImage, alt: 'Monthly 예시 화면에서 이번 달 현황 카드 강조' },
 analysis: { src: analysisImage, alt: 'Monthly 예시 화면 하단의 월별 분석 버튼 강조' },
}

export default function MonthlyGuide({ kind }: { kind: keyof typeof guideImages }) {
 const { src, alt } = guideImages[kind]
 return <div className="guide-daily-balance guide-monthly">
  <figure><img src={src} alt={alt} width="780" height="1354"/></figure>
  <div className="guide-monthly-copy">
  <section aria-label="Monthly 사용 방법" aria-hidden={kind !== 'overview'} inert={kind !== 'overview'}>
   <h3>한 달 예산과 수입을 한눈에 봐요</h3>
   <p><strong>기본지출</strong>에서 고정비와 생활 예산을 확인하고, <strong>그 외 지출</strong>과 <strong>수입</strong>에서 이번 달 항목을 기록해요.</p>
   <p className="guide-budget-note"><strong>이번 달 현황</strong>에서 총수입·총지출·순증감을 확인해요. 위쪽 화살표로 지난달도 볼 수 있어요.</p>
  </section>
  <section aria-label="기본지출 사용 방법" aria-hidden={kind !== 'basic'} inert={kind !== 'basic'}>
   <h3>고정비와 생활 예산을 관리해요</h3>
   <p>기본지출에서 고정지출을 선택해 항목을 추가하거나 수정하세요. 생활 예산에서는 요일별 하루 예산을 바꿀 수 있어요.</p>
  </section>
  <section aria-label="그 외 지출 사용 방법" aria-hidden={kind !== 'extra'} inert={kind !== 'extra'}>
   <h3>고정비와 생활 예산 외 지출을 기록해요</h3>
   <p>고정비와 생활 예산 외에 쓴 돈은 그 외 지출에 기록해요. 저장한 금액은 이번 달 총지출에 반영돼요.</p>
  </section>
  <section aria-label="수입 사용 방법" aria-hidden={kind !== 'income'} inert={kind !== 'income'}>
   <h3>이번 달에 들어온 돈을 기록해요</h3>
   <p><strong>수입</strong>에서 <strong>수입 추가</strong>를 눌러 월급이나 부수입을 기록해요.</p>
   <p className="guide-budget-note">저장한 금액은 이번 달 <strong>총수입</strong>과 <strong>순증감</strong>에 반영돼요.</p>
  </section>
  <section aria-label="이번 달 현황 사용 방법" aria-hidden={kind !== 'status'} inert={kind !== 'status'}>
   <h3>한 달 수입과 지출을 비교해요</h3>
   <p><strong>총수입</strong>은 기록한 수입의 합계예요. <strong>총지출</strong>은 기본지출 예산에 그 외 지출을 더한 금액이에요.</p>
   <p className="guide-budget-note"><strong>순증감</strong>은 총수입에서 총지출을 뺀 금액이에요.</p>
  </section>
  <section aria-label="월별 분석 사용 방법" aria-hidden={kind !== 'analysis'} inert={kind !== 'analysis'}>
   <h3>한 달 동안 어디에 썼는지 살펴봐요</h3>
   <p>Monthly 하단의 <strong>월별 분석</strong>을 누르면 <strong>월 현황</strong>에서 예산과 실제 결제액을 볼 수 있어요.</p>
   <p className="guide-budget-note"><strong>내역</strong>과 <strong>고정비</strong> 탭에서는 항목별 금액과 비중을 차트로 확인해요.</p>
  </section>
  </div>
 </div>
}
