export type TutorialPage = { id: string; title: string; lead: string; paragraphs: string[]; example?: readonly (readonly [string,string])[]; tip?: string; warning?: string; image?: {src:string;alt:string} }
// One source for the sequential onboarding guide and the upcoming feature manual.
// Only reviewed, implemented pages are included; the remaining five manuals follow separately.
export const tutorialPages: readonly TutorialPage[] = [
 {id:'accounts', title:'머니시트 계좌 사용 방법', lead:'', paragraphs:[]},
 {id:'account-transfer', title:'생활 예산을 옮겨주세요', lead:'', paragraphs:[]},
]
