import { fireEvent, screen } from '@testing-library/react'
export function openDaily() {
 const input = screen.queryByRole('textbox', { name: '한 달 생활 예산을 적어주세요' }) as HTMLInputElement | null
 if (!input) return
 if (!input.value) fireEvent.change(input, { target: { value: '330000' } })
 fireEvent.click(screen.getByRole('button', { name: '다음' }))
}
export function openPayment() {
 openDaily()
 if (screen.queryByRole('main', { name: '하루 예산 추천' })) fireEvent.click(screen.getByRole('button', { name: '다음' }))
}
export function openStart() {
 openPayment()
 if (screen.queryByRole('main', { name: '예산 분배 방식' })) {
  if (!screen.queryByRole('radio', { checked: true })) fireEvent.click(screen.getByRole('radio', { name: /세 번에 나누어/ }))
  fireEvent.click(screen.getByRole('button', { name: '다음' }))
 }
}
export function backToDaily() {
 if (screen.queryByRole('main', { name: '예산 입금 일정' })) fireEvent.click(screen.getByRole('button', { name: '뒤로가기' }))
 if (screen.queryByRole('main', { name: '첫 관리 시작일' }) || screen.queryByRole('main', { name: '예산 입금 안내' })) fireEvent.click(screen.getByRole('button', { name: '뒤로가기' }))
 if (screen.queryByRole('main', { name: '예산 분배 방식' })) fireEvent.click(screen.getByRole('button', { name: '뒤로가기' }))
}
export function backToFixed() {
 backToDaily()
 if (screen.queryByRole('main', { name: '하루 예산 추천' })) fireEvent.click(screen.getByRole('button', { name: '뒤로가기' }))
 if (screen.queryByRole('main', { name: '생활 예산 입력' })) fireEvent.click(screen.getByRole('button', { name: '뒤로가기' }))
}
export function finishSetup() { openStart(); if(screen.queryByRole('main',{name:'첫 관리 시작일'}))fireEvent.click(screen.getByRole('button',{name:'다음'}));const complete=screen.queryByRole('button',{name:'완료'});if(complete)fireEvent.click(complete) }
