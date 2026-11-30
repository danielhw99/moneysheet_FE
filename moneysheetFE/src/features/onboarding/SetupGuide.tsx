import { useOnboarding } from './OnboardingProvider'
export default function SetupGuide() {
  const guide = useOnboarding()
  if (guide?.stage !== 'setup') return null
  return <aside className="setup-guide" aria-label="첫 예산 설정 안내">
    <div><b>고정비와 식비 세팅은 지출 모니터링의 첫 단계입니다</b><p>매 달 고정적으로 지출되는 항목을 정리해보세요.<br/>사소한 항목이라도 티끌모아 태산입니다.⛰️</p></div>
    <button className="text-button" type="button" onClick={guide.skip}>확인</button>
  </aside>
}
