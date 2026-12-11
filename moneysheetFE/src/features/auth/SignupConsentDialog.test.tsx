import {fireEvent,render,screen,within} from '@testing-library/react'
import {expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import SignupConsentDialog from './SignupConsentDialog'
mockDialog()
it('all consent immediately selects the documents and age without opening them',()=>{
 const onContinue=vi.fn();render(<SignupConsentDialog disabled={false} onClose={vi.fn()} onContinue={onContinue}/>)
 const next=screen.getByRole('button',{name:'동의하고 계속하기'})
 expect(next).toBeDisabled();fireEvent.click(screen.getByRole('checkbox',{name:'모두 동의합니다'}))
 expect(screen.getAllByRole('dialog')).toHaveLength(1)
 expect(screen.getAllByRole('checkbox').every(box=>(box as HTMLInputElement).checked)).toBe(true)
 fireEvent.click(next);expect(onContinue).toHaveBeenCalledWith({termsAgreed:true,privacyAgreed:true,ageConfirmed:true})
 fireEvent.click(screen.getByRole('checkbox',{name:'모두 동의합니다'}));expect(next).toBeDisabled();expect(screen.getAllByRole('checkbox').every(box=>!(box as HTMLInputElement).checked)).toBe(true)
})
it('permits individual consent without reading while keeping viewing separate from consent',()=>{
 render(<SignupConsentDialog disabled={false} onClose={vi.fn()} onContinue={vi.fn()}/>)
 for(const name of ['이용약관','개인정보처리방침']){
  fireEvent.click(screen.getByRole('link',{name:`${name} 보기`}))
  const document=screen.getByRole('dialog',{name})
  expect(within(document).queryByRole('button',{name:'확인하고 동의'})).not.toBeInTheDocument()
  fireEvent.click(within(document).getByRole('button',{name:'닫기'}))
  const checkbox=screen.getByRole('checkbox',{name:`${name} 동의 (필수)`});expect(checkbox).not.toBeChecked();fireEvent.click(checkbox);expect(checkbox).toBeChecked()
 }
 const next=screen.getByRole('button',{name:'동의하고 계속하기'})
 expect(next).toBeDisabled();fireEvent.click(screen.getByRole('checkbox',{name:/만 14세/}));expect(next).toBeEnabled()
 fireEvent.click(screen.getByRole('checkbox',{name:'이용약관 동의 (필수)'}));expect(next).toBeDisabled()
})
it('Escape cancels only the current consent dialog, and pending authentication blocks dismissal',()=>{
 const onClose=vi.fn();const view=render(<SignupConsentDialog disabled={false} onClose={onClose} onContinue={vi.fn()}/>)
 fireEvent(screen.getByRole('dialog'),new Event('cancel',{bubbles:false,cancelable:true}));expect(onClose).toHaveBeenCalledTimes(1)
 view.rerender(<SignupConsentDialog disabled onClose={onClose} onContinue={vi.fn()}/>);fireEvent(screen.getByRole('dialog'),new Event('cancel',{bubbles:false,cancelable:true}))
 expect(onClose).toHaveBeenCalledTimes(1);expect(screen.queryByRole('button',{name:'취소'})).not.toBeInTheDocument();expect(screen.getAllByRole('checkbox').every(box=>(box as HTMLInputElement).disabled)).toBe(true)
})

it('dismisses on a backdrop press but not on content or a drag starting inside',()=>{
 const onClose=vi.fn();const view=render(<SignupConsentDialog disabled={false} onClose={onClose} onContinue={vi.fn()}/>)
 const dialog=screen.getByRole('dialog')
 vi.spyOn(dialog,'getBoundingClientRect').mockReturnValue({left:16,right:304,top:100,bottom:450} as DOMRect)
 const press=(x:number,y:number)=>{fireEvent.pointerDown(dialog,{clientX:x,clientY:y});fireEvent.click(dialog,{clientX:2,clientY:2})}
 fireEvent.click(screen.getByRole('heading'));expect(onClose).not.toHaveBeenCalled()
 press(30,120);expect(onClose).not.toHaveBeenCalled()
 press(2,2);expect(onClose).toHaveBeenCalledTimes(1)
 view.rerender(<SignupConsentDialog disabled onClose={onClose} onContinue={vi.fn()}/>);press(2,2);expect(onClose).toHaveBeenCalledTimes(1)
})
