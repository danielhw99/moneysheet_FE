import type { LivingBudgetPaymentMode } from '../../data/models'

export default function LivingBudgetPaymentInstructions({mode}:{mode:LivingBudgetPaymentMode}) {
 return <>
   <b>생활 예산은 어떻게 입금하나요?</b>
   <p>{mode==='monthStart'?'월 1일에 한 달 생활 예산 전액을 Main 계산 잔액에 반영해요. 표시된 월 전체 금액을 Main 계좌에 직접 입금해 주세요.':'1차는 1일(1~10일 생활 예산), 2차는 11일(11~20일 생활 예산), 3차는 21일(21일~말일 생활 예산)에 반영해요. 각 회차에 표시된 금액을 Main 계좌에 직접 입금해 주세요.'}</p>
   <p>첫 관리 월에는 설정한 생활 예산 시작일부터 계산해요.</p>
   <p>머니시트가 실제 은행 이체를 하지는 않아요. 이 생활 예산을 Daily 일반 입금으로 다시 기록하면 중복 반영될 수 있어요.</p>
 </>
}
