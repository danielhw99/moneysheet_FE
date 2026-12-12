export default function BudgetStartScreen({ onDetailedSetup }: { onDetailedSetup: () => void }) {
 return <main className="detail-shell budget-start-screen" aria-label="시작하기">
  <div className="budget-start-actions">
   <button type="button" className="primary-button" disabled>빠른 시작</button>
   <button type="button" className="secondary-button" onClick={onDetailedSetup}>예산 상세 설정</button>
  </div>
 </main>
}
