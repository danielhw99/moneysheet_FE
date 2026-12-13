export type TutorialPage = { id: string; title: string; lead: string; paragraphs: string[]; example?: readonly (readonly [string,string])[]; tip?: string; warning?: string; image?: {src:string;alt:string} }
// One source for the sequential onboarding guide and the upcoming feature manual.
// Only reviewed, implemented pages are included; the remaining five manuals follow separately.
export const tutorialPages: readonly TutorialPage[] = [
 {id:'accounts', title:'머니시트 계좌 사용 방법', lead:'계좌를 두 가지 역할로 나누어 사용해요.', paragraphs:[]},
]
