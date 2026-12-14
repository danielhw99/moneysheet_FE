export default function DailyBudgetExample({ kind }: { kind: 'free' | 'budget' }) {
 return (
  <div className="guide-free-equation" role="img" aria-label="오늘 생활 예산 11,000원 - 커피 2,000원 ⇒ 여유비 9,000원">
   <div className="guide-free-equation-row" aria-hidden="true">
    <div data-emphasized={kind === 'budget'}><svg width="26" height="26" viewBox="0 0 32 32" fill="none"><rect x="4" y="9" width="24" height="19" rx="4" fill="#d5a579"/><path d="M7 5h17v8H7z" fill="#a6bf9e"/><path d="M5 13h22" stroke="#936b48" strokeWidth="1.5"/><rect x="20" y="16" width="10" height="7" rx="2" fill="#ebc8a4"/><circle cx="23" cy="19.5" r="1" fill="#936b48"/></svg><span>오늘 생활 예산</span><strong>11,000원</strong></div>
    <b>−</b>
    <div><svg width="26" height="26" viewBox="0 0 32 32" fill="none"><path d="M7 11h17v10a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7V11Z" fill="#d9b990" stroke="#72553c" strokeWidth="1.5"/><path d="M24 13h2a4 4 0 0 1 0 8h-2M12 3v4M18 3v4" stroke="#72553c" strokeWidth="1.5" strokeLinecap="round"/></svg><span>커피</span><strong>2,000원</strong></div>
    <b>→</b>
    <div className="guide-free-equation-result" data-emphasized={kind === 'free'}><svg width="26" height="26" viewBox="0 0 32 32" fill="none"><ellipse cx="13" cy="25" rx="9" ry="4" fill="#c99b49"/><path d="M4 20v5c0 2 4 4 9 4s9-2 9-4v-5" fill="#dfb75e"/><ellipse cx="13" cy="20" rx="9" ry="4" fill="#f1d587"/><circle cx="22" cy="12" r="8" fill="#f1d587" stroke="#c99b49" strokeWidth="1.5"/><path d="M22 8v8m-2-7h3a2 2 0 0 1 0 4h-2a2 2 0 0 0 0 3h3" stroke="#aa7c30" strokeWidth="1.3" strokeLinecap="round"/></svg><span>여유비</span><strong>9,000원</strong></div>
   </div>
  </div>
 )
}
