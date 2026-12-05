import type { TutorialPage } from './tutorialPages'

// Keep the author's original copy intact; image pages reveal it on demand.
export default function TutorialCopy({page}:{page:TutorialPage}) {
 return <>
  <p className="tutorial-lead">{page.lead}</p>
  {page.example&&<section className="tutorial-example" aria-label="설명용 예시"><small>예시</small><dl>{page.example.map(([label,value],index)=><div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>}
  {page.paragraphs.map((text,index)=><p key={index}>{text}</p>)}
  {page.tip&&<aside className="tutorial-tip"><b>💡 tip</b><p>{page.tip}</p></aside>}
  {page.warning&&<aside className="tutorial-warning"><b>⚠ Warning</b><p>{page.warning}</p></aside>}
 </>
}
