import type { FoodPaymentMode } from '../../data/models'
export type TutorialPage = { id: string; paymentMode?: FoodPaymentMode; title: string; lead: string; paragraphs: string[]; example?: readonly (readonly [string,string])[]; tip?: string; warning?: string; image?: {src:string;alt:string} }
// One source for the sequential onboarding guide and the upcoming feature manual.
// Only reviewed, implemented pages are included; the remaining five manuals follow separately.
export const tutorialPages: readonly TutorialPage[] = [
 {id:'accounts', title:'머니시트 계좌 사용 방법', lead:'', paragraphs:[]},
 {id:'account-transfer-once', paymentMode:'monthStart', title:'생활 예산을 옮겨주세요', lead:'', paragraphs:[]},
 {id:'account-transfer-split', paymentMode:'threeInstallments', title:'생활 예산을 옮겨주세요', lead:'', paragraphs:[]},
]

export function guidePagesFor(paymentMode?: FoodPaymentMode) {
 return tutorialPages.filter(page => !page.paymentMode || page.paymentMode === paymentMode)
}
