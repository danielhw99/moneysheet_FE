import {fireEvent,render,screen} from '@testing-library/react'
import {expect,it} from 'vitest'
import PasswordResetNewPassword from './PasswordResetNewPassword'
function setup(){
 const view=render(<PasswordResetNewPassword email="person@example.com"/>)
 const password=screen.getByLabelText('새 비밀번호',{exact:true}),confirmation=screen.getByLabelText('비밀번호 확인',{exact:true})
 const fill=(first:string,second=first)=>{fireEvent.change(password,{target:{value:first}});fireEvent.change(confirmation,{target:{value:second}});fireEvent.blur(password);fireEvent.blur(confirmation)}
 return {view,password,confirmation,fill}
}
it.each(['1234567890','a'.repeat(20),'😀'.repeat(10),'😀'.repeat(20),'  한글 비밀번호  '])('uses the signup code-point boundary and preserves whitespace %s',value=>{
 const {fill,password}=setup();fill(value)
 expect(password).toHaveValue(value);expect(screen.getByRole('status')).toHaveTextContent('비밀번호가 일치해요.')
 expect(password).toHaveAttribute('aria-invalid','false')
})
it.each(['short','a'.repeat(21),'😀'.repeat(9),'😀'.repeat(21)])('rejects the password length %s',value=>{
 const {fill,password}=setup();fill(value)
 expect(password).toHaveAttribute('aria-invalid','true');expect(screen.getByText('비밀번호는 10~20자로 입력해 주세요.')).toBeVisible()
 expect(screen.queryByRole('status')).toBeNull()
})
it('reports a mismatch and updates when either field changes',()=>{
 const {fill,password,confirmation}=setup();fill('FirstPassword1','OtherPassword2')
 expect(screen.getByText('비밀번호가 일치하지 않아요.')).toBeVisible()
 fireEvent.change(confirmation,{target:{value:'FirstPassword1'}});expect(screen.getByRole('status')).toBeVisible()
 fireEvent.change(password,{target:{value:'AnotherPassword3'}});expect(screen.queryByRole('status')).toBeNull()
})
it('toggles each visibility independently and clears the corresponding field',()=>{
 const {fill,password,confirmation}=setup();fill('FirstPassword1')
 fireEvent.click(screen.getByRole('button',{name:'새 비밀번호 표시'}))
 expect(password).toHaveAttribute('type','text');expect(confirmation).toHaveAttribute('type','password')
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 확인 표시'}));expect(confirmation).toHaveAttribute('type','text')
 fireEvent.click(screen.getByRole('button',{name:'새 비밀번호 지우기'}));expect(password).toHaveValue('');expect(confirmation).toHaveValue('FirstPassword1')
 fireEvent.click(screen.getByRole('button',{name:'비밀번호 확인 지우기'}));expect(confirmation).toHaveValue('')
 expect(screen.getByRole('button',{name:'비밀번호 변경'})).toBeDisabled()
})
it('drops password values when the screen is left',()=>{
 const {view,fill}=setup();fill('FirstPassword1');view.unmount()
 render(<PasswordResetNewPassword email="person@example.com"/>)
 expect(screen.getByLabelText('새 비밀번호',{exact:true})).toHaveValue('')
 expect(screen.getByLabelText('비밀번호 확인',{exact:true})).toHaveValue('')
})
