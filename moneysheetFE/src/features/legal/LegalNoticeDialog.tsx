import { useEffect, useId, useRef } from 'react'
import { legalDocuments, openSourcePolicy, type LegalDocumentKind } from './legalDocuments'
import notices from './opensource.generated.json'

export default function LegalNoticeDialog({kind,onClose}:{kind:LegalDocumentKind|null;onClose:()=>void}) {
 const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null)
 const id=useId()
 const title=kind==='opensource'?'오픈소스 라이선스':kind?legalDocuments[kind].title:''
 useEffect(()=>{
  if(!kind || !dialog.current)return
  const element=dialog.current,opener=document.activeElement instanceof HTMLElement?document.activeElement:null
  element.showModal();heading.current?.focus({preventScroll:true})
  return()=>{if(element.open)element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
 },[kind])
 if(!kind)return null
 return <dialog ref={dialog} className="legal-dialog" aria-labelledby={id} onCancel={event=>{event.preventDefault();onClose()}}>
  <header className="legal-dialog-header"><h1 ref={heading} tabIndex={-1} id={id}>{title}</h1><button type="button" className="text-button" onClick={onClose}>닫기</button></header>
  <div className="legal-dialog-content" tabIndex={0} aria-label={`${title} 본문`}>
   {kind==='opensource'?<>{openSourcePolicy.map(section=><section key={section.title}><h2>{section.title}</h2><p>{section.body}</p></section>)}<p><a href="https://opensource.org/license/mit" target="_blank" rel="noopener noreferrer">MIT 라이선스 안내</a> · <a href="https://openfontlicense.org/" target="_blank" rel="noopener noreferrer">SIL Open Font License 안내</a></p><h2>구성요소별 라이선스·저작권 원문</h2>{notices.map(item=><section key={item.name}><h2>{item.name} {item.version}</h2><p>{item.license}</p><pre>{item.text}</pre></section>)}</>:<>
    <p>시행일: 2026.12.01</p>
    {legalDocuments[kind].sections.map(section=><section key={section.title}><h2>{section.title}</h2><p>{section.body}</p></section>)}
   </>}
  </div>
 </dialog>
}
