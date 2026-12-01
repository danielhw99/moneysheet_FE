import { fireEvent, screen, within } from '@testing-library/react'

export function acceptSignupDocuments() {
 for (const name of ['이용약관','개인정보처리방침']) {
  fireEvent.click(screen.getByRole('link',{name}))
  const content=within(screen.getByRole('dialog',{name})).getByLabelText(/본문$/)
  Object.defineProperties(content,{clientHeight:{configurable:true,value:200},scrollHeight:{configurable:true,value:1000},scrollTop:{configurable:true,value:800}})
  fireEvent.scroll(content)
  fireEvent.click(screen.getByRole('button',{name:'확인하고 동의'}))
 }
}
