import {fireEvent,render,screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {createRef,useState} from 'react'
import {expect,it,vi} from 'vitest'
import ClearableInput from './ClearableInput'
function Field({disabled=false,readOnly=false}:{disabled?:boolean;readOnly?:boolean}){
 const [value,setValue]=useState('example@email.com')
 return <ClearableInput aria-label="이메일" value={value} onChange={event=>setValue(event.target.value)} onClear={()=>setValue('')} disabled={disabled} readOnly={readOnly}/>
}
it('clears only the controlled value, keeps focus and does not submit the form',async()=>{
 const submit=vi.fn();render(<form onSubmit={submit}><Field/><input aria-label="다른 입력" defaultValue="keep"/></form>)
 expect(screen.getByLabelText('이메일')).toHaveAttribute('autocomplete','off')
 await userEvent.click(screen.getByRole('button',{name:'입력 내용 지우기'}))
 expect(screen.getByLabelText('이메일')).toHaveValue('');expect(screen.getByLabelText('이메일')).toHaveFocus()
 expect(screen.getByLabelText('다른 입력')).toHaveValue('keep');expect(submit).not.toHaveBeenCalled()
 expect(screen.queryByRole('button')).not.toBeInTheDocument()
 await userEvent.type(screen.getByLabelText('이메일'),'new');expect(screen.getByRole('button')).toBeInTheDocument()
})
it.each(['disabled','readOnly','fieldset'] as const)('blocks clearing for %s',kind=>{
 const clear=vi.fn();render(<fieldset disabled={kind==='fieldset'}><ClearableInput aria-label="locked" value="keep" onClear={clear} disabled={kind==='disabled'} readOnly={kind==='readOnly'}/></fieldset>)
 fireEvent.click(screen.getByRole('button'));expect(clear).not.toHaveBeenCalled();expect(screen.getByLabelText('locked')).toHaveValue('keep')
})
it('does not interrupt composition and permits clearing after composition ends',()=>{
 render(<Field/>);const input=screen.getByLabelText('이메일')
 fireEvent.compositionStart(input);expect(screen.getByRole('button')).toBeDisabled()
 fireEvent.compositionEnd(input);fireEvent.click(screen.getByRole('button'));expect(input).toHaveValue('')
})
it('keeps the password hidden and its trailing action separate from clearing',()=>{
 const clear=vi.fn(),toggle=vi.fn();render(<ClearableInput aria-label="비밀번호" type="password" autoComplete="current-password" value="secret" onClear={clear} clearLabel="비밀번호 지우기" trailingAction={<button type="button" onClick={toggle}>비밀번호 표시</button>}/>)
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 지우기'}));expect(clear).toHaveBeenCalledOnce();expect(toggle).not.toHaveBeenCalled()
 expect(screen.getByLabelText('비밀번호')).toHaveAttribute('type','password');expect(screen.getByLabelText('비밀번호')).toHaveAttribute('autocomplete','current-password')
})

it('forwards the input ref used by record forms to restore focus',()=>{
 const ref=createRef<HTMLInputElement>();render(<ClearableInput ref={ref} aria-label="내용" value="keep" onClear={vi.fn()}/>)
 expect(ref.current).toBe(screen.getByLabelText('내용'));ref.current?.focus();expect(screen.getByLabelText('내용')).toHaveFocus()
})
