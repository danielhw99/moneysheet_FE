import {useEffect,useId,useRef,useState,type RefObject} from 'react'
import LegalNoticeDialog from '../legal/LegalNoticeDialog'
import {publicLegalPath} from '../legal/publicLegalLinks'

export type SignupConsent={termsAgreed:boolean;privacyAgreed:boolean;ageConfirmed:boolean}
type Document='terms'|'privacy'
export default function SignupConsentDialog({disabled,onClose,onContinue,returnFocusRef,failure}:{failure?:string;returnFocusRef?:RefObject<HTMLElement|null>;disabled:boolean;onClose:()=>void;onContinue:(consent:SignupConsent)=>void}){
 const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null),allBox=useRef<HTMLInputElement>(null)
 const id=useId(),backdropPress=useRef(false)
 const [terms,setTerms]=useState(false),[privacy,setPrivacy]=useState(false),[age,setAge]=useState(false)
 const [legal,setLegal]=useState<Document|null>(null)
 const all=terms&&privacy&&age
 useEffect(()=>{
  const element=dialog.current,opener=document.activeElement instanceof HTMLElement?document.activeElement:null
  if(!element)return
  element.showModal();heading.current?.focus({preventScroll:true})
  return()=>{if(element.open)element.close();const target=returnFocusRef?.current??opener;if(target?.isConnected&&!target.matches(':disabled'))target.focus({preventScroll:true})}
 },[returnFocusRef])
 useEffect(()=>{if(allBox.current)allBox.current.indeterminate=!all&&(terms||privacy||age)},[all,terms,privacy,age])
 const openDocument=(kind:Document)=>{if(!disabled)setLegal(kind)}
 return <>
  <dialog ref={dialog} className="signup-consent-dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onCancel={event=>{event.preventDefault();if(!disabled)onClose()}}
   onPointerDown={event=>{
    const rect=event.currentTarget.getBoundingClientRect()
    backdropPress.current=event.target===event.currentTarget&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)
   }} onPointerCancel={()=>{backdropPress.current=false}} onClick={event=>{
    const outsideStart=backdropPress.current;backdropPress.current=false
    if(disabled||!outsideStart||event.target!==event.currentTarget)return
    const rect=event.currentTarget.getBoundingClientRect()
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)onClose()
   }}>
   <header className="signup-consent-header"><h2 ref={heading} tabIndex={-1} id={`${id}-title`}>이용약관에 동의해 주세요.</h2></header>
   <p id={`${id}-description`}>서비스를 이용하기 위해서는 아래의 내용에 동의하셔야 합니다.</p>
   <div className="signup-consent-options">
    <label className="policy signup-consent-all"><input ref={allBox} type="checkbox" checked={all} disabled={disabled} onChange={()=>{
     setTerms(!all);setPrivacy(!all);setAge(!all)
    }}/><span>모두 동의합니다</span></label>
    <label className="policy"><input type="checkbox" checked={age} disabled={disabled} onChange={event=>setAge(event.target.checked)}/><span><strong>(필수)</strong> 만 14세 이상입니다.</span></label>
    {([{kind:'terms',title:'이용약관',checked:terms,set:setTerms},{kind:'privacy',title:'개인정보처리방침',checked:privacy,set:setPrivacy}] as const).map(item=><div className="signup-consent-document" key={item.kind}>
     <label className="policy"><input type="checkbox" aria-label={`${item.title} 동의 (필수)`} checked={item.checked} disabled={disabled} onChange={event=>item.set(event.target.checked)}/><span><strong>(필수)</strong> Moneysheet {item.title}에 동의합니다.</span></label>
     <a href={publicLegalPath(item.kind,import.meta.env.BASE_URL)} aria-label={`${item.title} 보기`} aria-disabled={disabled} onClick={event=>{event.preventDefault();openDocument(item.kind)}}>보기</a>
    </div>)}
   </div>
   {failure&&<p className="field-error" role="alert">{failure}</p>}
   <button type="button" className="primary-button" disabled={disabled||!all} onClick={()=>{if(!disabled&&all)onContinue({termsAgreed:terms,privacyAgreed:privacy,ageConfirmed:age})}}>동의하고 계속하기</button>
  </dialog>
  <LegalNoticeDialog kind={legal} onClose={()=>setLegal(null)}/>
 </>
}
