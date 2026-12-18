import {fireEvent,render,screen} from '@testing-library/react'
import {describe,expect,it,vi} from 'vitest'
import {mockDialog} from '../../test/mockDialog'
import GoogleAuthDialog from './GoogleAuthDialog'
mockDialog()
describe('Google 인증 안내',()=>{
 it('대기 중 계정 목록을 표시하지 않고 취소와 Escape를 처리한다',()=>{
  const cancel=vi.fn();render(<GoogleAuthDialog state="waiting" onCancel={cancel} onContinue={vi.fn()} onRetry={vi.fn()}/>);
  expect(screen.getByRole('dialog',{name:'Google 로그인 중이에요'})).toHaveAttribute('open');expect(screen.getByRole('status')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'취소'}));fireEvent(screen.getByRole('dialog'),new Event('cancel',{cancelable:true}));expect(cancel).toHaveBeenCalledTimes(2)
 })
 it('차단과 실패의 재시도 경로를 구분하고 중복 동작을 막는다',()=>{
  const next=vi.fn(),retry=vi.fn(),cancel=vi.fn();const view=render(<GoogleAuthDialog state="blocked" onCancel={cancel} onContinue={next} onRetry={retry}/>);
  fireEvent.click(screen.getByRole('button',{name:'현재 화면에서 계속'}));expect(next).toHaveBeenCalledOnce();expect(retry).not.toHaveBeenCalled()
  view.rerender(<GoogleAuthDialog state="error" onCancel={cancel} onContinue={next} onRetry={retry}/>);fireEvent.click(screen.getByRole('button',{name:'다시 시도'}));expect(retry).toHaveBeenCalledOnce()
  view.rerender(<GoogleAuthDialog state="error" disabled onCancel={cancel} onContinue={next} onRetry={retry}/>);fireEvent.click(screen.getByRole('button',{name:'다시 시도'}));fireEvent(screen.getByRole('dialog'),new Event('cancel',{cancelable:true}));expect(retry).toHaveBeenCalledOnce();expect(cancel).not.toHaveBeenCalled()
 })
 it('닫힌 뒤 원래 버튼에 포커스를 돌린다',()=>{
  const opener=document.createElement('button');document.body.append(opener);opener.focus()
  const view=render(<GoogleAuthDialog state="waiting" onCancel={vi.fn()} onContinue={vi.fn()} onRetry={vi.fn()}/>);view.unmount();expect(opener).toHaveFocus();opener.remove()
 })
})

it.each(['waiting','blocked','error'] as const)('탈퇴 본인 확인 %s 안내에는 로그인 문구를 쓰지 않는다',state=>{
 render(<GoogleAuthDialog purpose="reauth" state={state} onCancel={vi.fn()} onContinue={vi.fn()} onRetry={vi.fn()}/>);
 expect(screen.getByRole('dialog')).toHaveTextContent('본인 확인');expect(screen.getByRole('dialog')).not.toHaveTextContent('로그인')
})

it('탈퇴 본인 확인에서만 연결된 계정을 표시한다',()=>{
 const props={state:'waiting' as const,onCancel:vi.fn(),onContinue:vi.fn(),onRetry:vi.fn(),account:{nickname:'테스트',email:'linked@example.com'}}
 const view=render(<GoogleAuthDialog {...props} purpose="reauth"/>);
 expect(screen.getByLabelText('본인 확인할 Google 계정 linked@example.com')).toHaveTextContent('테스트');expect(screen.getByLabelText('본인 확인할 Google 계정 linked@example.com')).toHaveTextContent('linked@example.com');
 view.rerender(<GoogleAuthDialog {...props}/>);expect(screen.queryByLabelText('본인 확인할 Google 계정 linked@example.com')).not.toBeInTheDocument()
})
