import type { TutorialPage } from './tutorialPages'
import './guide-manual.css'

function AccountPicture({ reserve = false }: { reserve?: boolean }) {
 return <svg viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true">
  {reserve ? <><path d="M8 25 32 11l24 14H8Z" fill="#B8C7DC"/><path d="M12 49h40v6H12z" fill="#8198B7"/><path d="M17 29v17m15-17v17m15-17v17" stroke="#A4B6CE" strokeWidth="6" strokeLinecap="round"/><circle cx="32" cy="21" r="3" fill="#607B9C"/></> : <><rect x="9" y="17" width="46" height="34" rx="7" fill="#D69B73"/><path d="M10 25h44" stroke="#AB724E" strokeWidth="3"/><rect x="35" y="31" width="23" height="14" rx="4" fill="#EBC29E"/><circle cx="42" cy="38" r="2.5" fill="#98603D"/><path d="M18 13h23v10H18z" fill="#B6CDB7"/></>}
 </svg>
}

function PaymentArrow() {
 return <svg viewBox="0 0 20 64" width="20" height="64" fill="none" aria-hidden="true"><path d="M10 59V5M3 13l7-8 7 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}

export default function GuideManualContent({ page }: { page: TutorialPage }) {
 const transfer = page.id === 'account-transfer'
 if (!transfer && page.id !== 'accounts') return null
 return <div className="guide-account-manual" data-transfer={transfer}>
  <section className="guide-account-section" aria-label="Main 계좌 설명">
   <div className="guide-account-picture"><span className="guide-account-number">1</span><AccountPicture/><div><strong>Main 계좌</strong><span>매일 사용하는 돈</span></div></div>
   <div className="guide-account-copy">
    <div className="guide-account-role" aria-hidden={transfer}>
     <h3>가장 많이 사용하는 계좌</h3>
     <p>평소 결제하고 입출금하는 계좌를 <strong>Main 계좌</strong>로 사용</p>
    </div>
    {transfer && <section className="guide-payment-paths" aria-label="예산을 Main 계좌로 이동">
     <section className="guide-payment-group" aria-label="생활 예산 지급 방식">
      <span className="guide-payment-caption">생활 예산 지급</span>
      <div className="guide-payment-lanes">
       <div className="guide-payment-lane"><PaymentArrow/><div><strong>월 1회 지급</strong><span>매월 1일에 전액</span></div></div>
       <span className="guide-payment-or">OR</span>
       <div className="guide-payment-lane"><PaymentArrow/><div><strong>월 3회 지급</strong><span>1일·11일·21일에 분할</span></div></div>
      </div>
     </section>
     <section className="guide-payment-group guide-fixed-payment" aria-label="고정비 지급 방식">
      <span className="guide-payment-caption">고정비 지급</span>
      <div className="guide-payment-lane"><PaymentArrow/><div><strong>지급할 금액</strong></div></div>
     </section>
    </section>}
   </div>
  </section>
  <section className="guide-account-section" aria-label="고정비와 생활 예산 계좌 설명">
   <div className="guide-account-picture"><span className="guide-account-number">2</span><AccountPicture reserve/><div><strong>고정비·생활 예산 계좌</strong><span>미리 준비해 두는 돈</span></div></div>
   <div className="guide-account-copy">
    <div className="guide-account-role" aria-hidden={transfer}>
     <h3>고정비와 생활 예산비 관리 계좌</h3>
     <p>고정비와 식비·생활비에 쓸 돈을 이 계좌에 미리 옮겨두세요.</p>
    </div>
    {transfer && <p className="guide-account-note guide-transfer-note">예산을 직접 Main 계좌로 옮겨주세요.</p>}
   </div>
  </section>
 </div>
}
