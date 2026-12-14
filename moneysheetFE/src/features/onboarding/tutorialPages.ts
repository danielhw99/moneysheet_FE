import type { LivingBudgetPaymentMode } from '../../data/models'
export type TutorialPage = { id: string; paymentMode?: LivingBudgetPaymentMode; title: string; lead: string; paragraphs: string[]; example?: readonly (readonly [string,string])[]; tip?: string; warning?: string; image?: {src:string;alt:string} }
// One source for the sequential onboarding guide and the upcoming feature manual.
// Add each new manual page here as it is implemented and reviewed.
export const tutorialPages: readonly TutorialPage[] = [
 {id:'accounts', title:'머니시트 계좌 사용 방법', lead:'', paragraphs:[]},
 {id:'account-transfer-once', paymentMode:'monthStart', title:'생활 예산을 옮겨주세요', lead:'', paragraphs:[]},
 {id:'account-transfer-split', paymentMode:'threeInstallments', title:'생활 예산을 옮겨주세요', lead:'', paragraphs:[]},
 {id:'daily-balance', title:'계산 잔액을 확인해요', lead:'', paragraphs:[]},
 {id:'daily-free', title:'오늘 여유비를 확인해요', lead:'', paragraphs:[]},
 {id:'daily-budget', title:'오늘 생활 예산을 확인해요', lead:'', paragraphs:[]},
 {id:'record-add', title:'내역을 추가해요', lead:'', paragraphs:[]},
 {id:'memo', title:'정산할 돈을 메모해요', lead:'', paragraphs:[]},
 {id:'fixed-payment', title:'고정비 기록', lead:'', paragraphs:[]},
 {id:'monthly', title:'Monthly를 확인해요', lead:'', paragraphs:[]},
 {id:'monthly-basic', title:'기본지출을 관리해요', lead:'', paragraphs:[]},
 {id:'monthly-extra', title:'그 외 지출을 기록해요', lead:'', paragraphs:[]},
 {id:'monthly-income', title:'수입을 기록해요', lead:'', paragraphs:[]},
 {id:'monthly-status', title:'이번 달 현황을 확인해요', lead:'', paragraphs:[]},
 {id:'monthly-analysis', title:'월별 분석을 확인해요', lead:'', paragraphs:[]},
 {id:'finish', title:'이제 시작해 볼까요?', lead:'', paragraphs:[]},
]

export function guidePagesFor(paymentMode?: LivingBudgetPaymentMode) {
 return tutorialPages.filter(page => !page.paymentMode || page.paymentMode === paymentMode)
}
