import daily from '../../assets/guides/desktop-daily.png'
import record from '../../assets/guides/desktop-record.png'
import side from '../../assets/guides/desktop-side.png'
import monthly from '../../assets/guides/desktop-monthly.png'
import budget from '../../assets/guides/desktop-budget.png'
import analysis from '../../assets/guides/desktop-analysis.png'

const pages: Record<string, { image: string; alt: string; heading: string; steps: string[]; note?: string }> = {
 'daily-balance': {image:daily,alt:'데스크톱 Daily의 계산 잔액과 생활 예산, 검색·필터 영역 강조',heading:'장부 위에서 Main 계좌의 예상 잔액을 확인해요',steps:['왼쪽 메뉴에서 Daily를 열고 위쪽 날짜를 선택하세요.','계산 잔액 아래의 잠금을 해제하면 실제 체크카드 계좌 잔액을 입력할 수 있어요. 입력 후 잠그면 저장돼요.'],note:'실제 계좌 잔액 입력은 계산 잔액을 바꾸지 않아요.'},
 'daily-free': {image:daily,alt:'데스크톱 Daily 상단의 여유비와 생활 예산 강조',heading:'오늘 쓸 수 있는 여유비를 장부와 함께 봐요',steps:['장부 위의 여유비에서 오늘 쓸 수 있는 금액을 확인하세요.','여유비는 전날 여유비와 오늘 생활 예산, 오늘의 일반 입출금을 반영해요.'],note:'정산받을 메모와 고정비 지급은 일반 내역과 구분해 기록하세요.'},
 'daily-budget': {image:daily,alt:'데스크톱 Daily 상단의 생활 예산 강조',heading:'선택한 날짜의 하루 생활 예산을 확인해요',steps:['Daily 위쪽에서 날짜를 바꾸면 해당 날짜의 생활 예산이 표시돼요.','요일별 금액을 바꾸려면 왼쪽 기본지출에서 생활 예산을 선택하세요.'],note:'생활 예산은 지급 방식에 맞춰 Main 계좌로 직접 옮겨 주세요.'},
 'record-add': {image:record,alt:'데스크톱 Daily 장부 오른쪽의 내역 작성 패널 강조',heading:'장부를 보면서 오른쪽에서 바로 작성해요',steps:['Daily 위쪽의 내역 추가를 선택하면 오른쪽 작성 패널이 열려요.','지출·입금, 날짜와 시간, 금액과 내용을 입력하고 결제수단·입금 방법을 선택해 저장하세요. 카테고리는 비워둘 수 있어요.','장부의 행을 선택하면 같은 패널에서 수정할 수 있어요. 검색과 전체·지출·입금 필터로 내역을 찾아보세요.'],note:'검색·필터 아래의 합계는 현재 표시된 내역만 집계해요.'},
 'memo': {image:side,alt:'데스크톱 Daily 오른쪽의 미완료 메모와 고정지출 영역 강조',heading:'오른쪽에서 정산 메모를 관리해요',steps:['Daily 오른쪽 미완료 메모에서 메모 추가를 선택하세요.','친구에게 정산받을 금액과 내용을 기록하고, 정산받으면 체크박스로 완료하세요.'],note:'메모는 여유비에 반영되지 않아요. 정산금을 일반 입금으로 중복 기록하지 마세요.'},
 'fixed-payment': {image:side,alt:'데스크톱 Daily 오른쪽 고정지출과 지급 기록 버튼 강조',heading:'고정지출의 지급 내역을 기록해요',steps:['Daily 오른쪽 고정지출에서 지급 기록을 선택하세요.','고정지출 예산 항목과 지급 금액, 결제수단을 선택해 저장하세요. 기존 기록을 선택하면 수정할 수 있어요.'],note:'월 고정비 잔액과 각 항목의 남은 예산을 확인하세요. 실제 이체는 직접 진행해야 해요.'},
 'monthly': {image:monthly,alt:'데스크톱 Monthly의 월간 장부와 월 현황 강조',heading:'월간 장부와 지출 구성을 나란히 봐요',steps:['왼쪽 Monthly에서 월을 선택하세요.','기본지출·그 외 지출·수입을 선택해 항목을 관리하고, 월 현황과 지출 구성에서 합계와 비중을 비교하세요.']},
 'monthly-basic': {image:budget,alt:'데스크톱 기본지출의 고정지출과 생활 예산 목록 강조',heading:'고정지출과 생활 예산을 따로 편집해요',steps:['왼쪽 기본지출 또는 Monthly의 기본지출을 선택하세요.','고정지출을 선택하면 항목을 추가·수정하고, 생활 예산을 선택하면 요일별 금액을 편집할 수 있어요.','편집 화면에서 잠금을 해제한 뒤 변경하고 저장하세요.'],note:'지난달과 미래 월은 조회만 할 수 있어요.'},
 'monthly-extra': {image:monthly,alt:'데스크톱 Monthly의 그 외 지출 항목 강조',heading:'고정비와 생활 예산 외 지출을 기록해요',steps:['왼쪽 그 외 지출 또는 Monthly의 그 외 지출을 선택하세요.','월을 확인한 뒤 항목과 금액을 기록하세요. 저장한 금액은 이번 달 총지출에 반영돼요.'],note:'Daily 일반 지출과 월간 그 외 지출은 별도로 집계돼요.'},
 'monthly-income': {image:monthly,alt:'데스크톱 Monthly의 수입 항목과 월 현황 강조',heading:'월 수입을 기록하고 순증감을 확인해요',steps:['왼쪽 수입 또는 Monthly의 수입을 선택하세요.','월을 확인한 뒤 수입 항목과 금액을 저장하세요. 월 현황의 총수입과 순증감에 반영돼요.'],note:'Monthly 수입은 Daily의 일반 입금과 별도로 집계돼요.'},
 'monthly-status': {image:monthly,alt:'데스크톱 Monthly의 총수입·총지출·순증감 강조',heading:'예산 기준으로 한 달 수입과 지출을 비교해요',steps:['Monthly에서 월을 선택하고 월 현황을 확인하세요.','총지출은 고정비 예산·생활 예산·그 외 지출의 합계예요. 순증감은 총수입에서 총지출을 뺀 금액이에요.']},
 'monthly-analysis': {image:analysis,alt:'데스크톱 월별 분석의 월 선택과 차트·상세 목록 강조',heading:'차트와 항목별 금액을 함께 비교해요',steps:['왼쪽 월별 분석 또는 Monthly 위쪽의 월별 분석을 선택하세요.','월 현황·내역·고정비 탭과 월을 선택하세요. 내역과 고정비에서는 항목별·결제수단별 분석 기준을 바꿀 수 있어요.','차트 옆의 목록에서 같은 기준의 금액과 비중을 확인하세요.'],note:'월 현황의 예산 기준 지출과 실제 결제수단 사용액은 집계 범위가 달라요.'},
}

export default function DesktopGuideContent({ id }: { id: string }) {
 const page=pages[id]
 if(!page)return null
 return <div className="desktop-guide-content">
  <figure><a href={page.image} target="_blank" rel="noreferrer"><img src={page.image} alt={page.alt + ' (새 창에서 크게 보기)'} width="1440" height="1000"/></a><figcaption>이미지를 선택하면 크게 볼 수 있어요. 금액과 내역은 설명용입니다.</figcaption></figure>
  <section aria-label={page.heading}><h3>{page.heading}</h3><ol>{page.steps.map(step=><li key={step}>{step}</li>)}</ol>{page.note&&<p className="desktop-guide-note">{page.note}</p>}</section>
 </div>
}
