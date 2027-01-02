import MonthlyGuide from './MonthlyGuide'
import FixedPaymentGuide from './FixedPaymentGuide'
import MemoGuide from './MemoGuide'
import RecordAddGuide from './RecordAddGuide'
import DailyBudgetGuide from './DailyBudgetGuide'
import DailyFreeGuide from './DailyFreeGuide'
import DailyBalanceGuide from './DailyBalanceGuide'
import type { TutorialPage } from './tutorialPages'
import './guide-manual.css'
import { useDesktopLayout } from '../../hooks/useDesktopLayout'
import DesktopGuideContent from './DesktopGuideContent'

function AccountPicture({ reserve = false }: { reserve?: boolean }) {
 return <svg viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true">
  {reserve ? <><path d="M8 25 32 11l24 14H8Z" fill="#B8C7DC"/><path d="M12 49h40v6H12z" fill="#8198B7"/><path d="M17 29v17m15-17v17m15-17v17" stroke="#A4B6CE" strokeWidth="6" strokeLinecap="round"/><circle cx="32" cy="21" r="3" fill="#607B9C"/></> : <><rect x="9" y="17" width="46" height="34" rx="7" fill="#D69B73"/><path d="M10 25h44" stroke="#AB724E" strokeWidth="3"/><rect x="35" y="31" width="23" height="14" rx="4" fill="#EBC29E"/><circle cx="42" cy="38" r="2.5" fill="#98603D"/><path d="M18 13h23v10H18z" fill="#B6CDB7"/></>}
 </svg>
}

function PaymentArrow({ down = false }: { down?: boolean }) {
 return <svg className={down ? 'guide-broad-arrow' : 'guide-broad-arrow guide-account-to-main-arrow'} data-direction={down ? 'down' : 'up'} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path d={down ? 'M14 0H86V65H100L50 100 0 65H14Z' : 'M50 0 100 26H86V100H14V26H0Z'} fill="currentColor"/>
 </svg>
}

export default function GuideManualContent({ page }: { page: TutorialPage }) {
 const desktop=useDesktopLayout()
 if(desktop && page.id !== 'finish' && !page.id.startsWith('account'))return <DesktopGuideContent id={page.id}/>
 if (page.id === 'finish') return <div className="guide-finish">
  <span className="guide-finish-mark" aria-hidden="true">✓</span>
  <p>앱설정에서 언제든 다시 확인하세요</p>
  <span className="guide-finish-path">앱 설정 <span aria-hidden="true">›</span> 사용 가이드</span>
 </div>
 if(page.id==='daily-balance')return <DailyBalanceGuide/>
 if(page.id==='daily-free')return <DailyFreeGuide/>
 if(page.id==='daily-budget')return <DailyBudgetGuide/>
 if(page.id==='record-add')return <RecordAddGuide/>
 if(page.id==='memo')return <MemoGuide/>
 if(page.id==='fixed-payment')return <FixedPaymentGuide/>
 if(page.id==='monthly')return <MonthlyGuide kind="overview"/>
 if(page.id==='monthly-basic')return <MonthlyGuide kind="basic"/>
 if(page.id==='monthly-extra')return <MonthlyGuide kind="extra"/>
 if(page.id==='monthly-income')return <MonthlyGuide kind="income"/>
 if(page.id==='monthly-status')return <MonthlyGuide kind="status"/>
 if(page.id==='monthly-analysis')return <MonthlyGuide kind="analysis"/>
 const transfer = !!page.paymentMode
 if (!transfer && page.id !== 'accounts') return null
 return <div className="guide-account-manual" data-transfer={transfer}>
  <section className="guide-account-section" aria-label="Main 계좌 설명">
   <div className="guide-account-picture"><span className="guide-account-number">1</span><AccountPicture/><div><strong>Main 계좌</strong><span>매일 사용하는 돈</span></div></div>
   <div className="guide-account-copy">
    <div className="guide-account-role" aria-hidden={transfer}>
     <h3>가장 많이 사용하는 계좌</h3>
     <p>평소 결제하고 입출금하는 계좌를 <strong>Main 계좌</strong>로 사용</p>
    </div>
    {transfer && <section className="guide-payment-paths guide-payment-action" aria-label="예산을 Main 계좌로 이동">
     <PaymentArrow/>
     <p>{page.paymentMode === 'monthStart' ? '지정한 생활 예산을 Main 계좌로 옮겨 주세요.' : '매월 1일·11일·21일에 해당 기간의 생활 예산을 Main 계좌로 옮겨 주세요. 첫 관리 월에는 설정한 시작일에 해당 회차 금액부터 옮겨 주세요.'}</p>
    </section>}
   </div>
  </section>
  <section className="guide-account-section" aria-label="고정비와 생활 예산 계좌 설명">
   <div className="guide-account-picture"><span className="guide-account-number">2</span><AccountPicture reserve/><div><strong>고정비·생활 예산 계좌</strong><span>미리 준비해 두는 돈</span></div></div>
   <div className="guide-account-copy">
    <div className="guide-account-role" aria-hidden={transfer}>
     <h3>고정비와 생활 예산 관리 계좌</h3>
     <p>고정비와 생활 예산에 쓸 돈을 이 계좌에 미리 옮겨두세요.</p>
    </div>
    {transfer && <section className="guide-payment-record" aria-label="고정비 지출 기록">
     <div className="guide-payment-action"><PaymentArrow down/><p>고정비 지출 기록</p></div>
     <div className="guide-fixed-examples" aria-label="고정비 예시">
      <div><svg viewBox="0 0 48 48" width="36" height="36" fill="none" aria-hidden="true"><rect x="13" y="5" width="22" height="38" rx="5" fill="#9AB8D5"/><rect x="16" y="9" width="16" height="25" rx="2" fill="#E7F1FA"/><path d="M21 38h6" stroke="#5C7D9E" strokeWidth="2" strokeLinecap="round"/><path d="m21 19 3 3 5-6" stroke="#7FA58C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg><span>통신비</span></div>
      <div><svg viewBox="0 0 48 48" width="36" height="36" fill="none" aria-hidden="true"><path d="M10 22h28v19H10z" fill="#E8C7A2"/><path d="m5 23 19-17 19 17" fill="#C98B78"/><path d="m5 23 19-17 19 17" stroke="#BA7A66" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><rect x="20" y="27" width="9" height="14" rx="2" fill="#A78269"/><rect x="12" y="26" width="6" height="7" rx="1" fill="#EAF2F4"/></svg><span>월세</span></div>
     </div>
    </section>}
   </div>
  </section>
 </div>
}
