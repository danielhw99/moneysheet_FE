import { useState } from 'react'
import Header from '../../components/Header'
import { releaseNotes } from './releaseNotes'
import './releaseNotes.css'

export default function PatchNotesScreen({onBack,initialVersion}:{onBack:()=>void;initialVersion?:string}) {
 const [selected,setSelected]=useState(()=>releaseNotes.find(release=>release.version===initialVersion)?.version ?? releaseNotes[0]?.version)
 const release=releaseNotes.find(item=>item.version===selected)
 return <main className="detail-shell patch-notes-screen">
  <Header title="패치노트" onBack={onBack}/>
  <div className="patch-notes-content">
   <p className="patch-notes-intro">머니시트의 새로운 기능과 개선 사항을 확인하세요.</p>
   <nav className="release-versions" aria-label="패치노트 버전">
    {releaseNotes.map(item=><button key={item.version} type="button" aria-pressed={item.version===selected} onClick={()=>setSelected(item.version)}>{item.version}</button>)}
   </nav>
   {release ? <article className="release-detail" aria-label={`${release.version} 변경사항`}>
    <header className="release-heading"><div><span>MoneySheet</span><h2>{release.version}</h2></div><time dateTime={release.date}>{release.date.replace(/-/g,'.')}</time></header>
    {release.sections.map(section=><section className="release-section" key={section.title} aria-label={section.title}>
     <h3>{section.title}</h3><ul>{section.items.map((text,index)=><li key={index}>{text}</li>)}</ul>
    </section>)}
    {!!release.notes.length&&<aside className="release-extra" aria-label="추가 안내">{release.notes.map((text,index)=><p key={index}>{text}</p>)}</aside>}
   </article> : <p className="patch-notes-intro">등록된 패치노트가 없습니다.</p>}
  </div>
 </main>
}
