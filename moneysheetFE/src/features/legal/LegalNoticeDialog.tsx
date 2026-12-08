import { useEffect, useId, useRef, useState } from 'react'
import { legalDocuments, openSourcePolicy, type LegalDocumentKind } from './legalDocuments'
import notices from './opensource.generated.json'

export default function LegalNoticeDialog({kind,onClose,onAgree,disabled=false}:{kind:LegalDocumentKind|null;onClose:()=>void;onAgree?:()=>void;disabled?:boolean}) {
 const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null)
 const id=useId()
 const content=useRef<HTMLDivElement>(null)
 const [readDocument,setReadDocument]=useState<LegalDocumentKind|null>(null)
 const consentMode=!!onAgree && kind!=='opensource'
 const checkEnd=()=>{
  const element=content.current
  if(kind && element && element.clientHeight>0 && element.scrollHeight-element.scrollTop-element.clientHeight<=1)setReadDocument(kind)
 }
 useEffect(()=>{
  setReadDocument(null)
  if(!kind)return
  const check=()=>{
   const element=content.current
   if(element && element.clientHeight>0 && element.scrollHeight-element.scrollTop-element.clientHeight<=1)setReadDocument(kind)
  }
  const frame=requestAnimationFrame(check)
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(check)
  if(content.current)observer?.observe(content.current)
  window.addEventListener('resize',check)
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('resize',check)}
 },[kind])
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
  <div ref={content} onScroll={checkEnd} className="legal-dialog-content" tabIndex={0} aria-label={`${title} 본문`}>
   {kind==='opensource'?<>{openSourcePolicy.map(section=><section key={section.title}><h2>{section.title}</h2><p>{section.body}</p></section>)}<p><a href="https://opensource.org/license/mit" target="_blank" rel="noopener noreferrer">MIT 라이선스 안내</a> · <a href="https://openfontlicense.org/" target="_blank" rel="noopener noreferrer">SIL Open Font License 안내</a></p><h2>구성요소별 라이선스·저작권 원문</h2>{notices.map(item=><section key={item.name}><h2>{item.name} {item.version}</h2><p>{item.license}</p><pre>{item.text}</pre></section>)}</>:<>
    <p>시행일: {legalDocuments[kind].effectiveDate.replace(/-/g, '.')}</p>
    {legalDocuments[kind].sections.map(section=><section key={section.title}><h2>{section.title}</h2><p>{section.body}</p></section>)}
   </>}
  </div>
  {consentMode && <footer className="legal-dialog-footer"><p className="form-help">문서 끝까지 확인한 후 동의해 주세요.</p><button type="button" className="primary-button" disabled={disabled || readDocument!==kind} onClick={()=>{if(disabled || readDocument!==kind)return;onAgree?.();onClose()}}>확인하고 동의</button></footer>}
 </dialog>
}
