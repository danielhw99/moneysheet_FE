import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import LivingBudgetSettingsFields from './LivingBudgetSettingsFields'

describe('생활 예산 설정',()=>{
 it('always requires livingBudget and has no usage toggle',()=>{
  render(<LivingBudgetSettingsFields mode="threeInstallments" setMode={vi.fn()} amounts={{weekday:'',saturday:'',sunday:''}} setAmounts={vi.fn()}/>)
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  for(const name of ['주중 하루 예산','토요일 하루 예산','일요일 하루 예산']) expect(screen.getByLabelText(name)).toBeRequired()
 })
 it('ON에서는 입력과 두 지급 방식 선택을 제공한다',()=>{
  render(<LivingBudgetSettingsFields mode="monthStart" setMode={vi.fn()} amounts={{weekday:'11000',saturday:'15000',sunday:'10000'}} setAmounts={vi.fn()} />)
  expect(screen.getByLabelText('지급 방식')).toHaveValue('monthStart')
  expect(screen.getByLabelText('주중 하루 예산')).not.toBeDisabled()
  for(const name of ['주중 하루 예산','토요일 하루 예산','일요일 하루 예산']){
   expect(screen.getByLabelText(name)).toBeRequired()
   expect(screen.getByLabelText(name)).toHaveAttribute('aria-required','true')
  }
  expect(screen.getAllByText('(필수)')).toHaveLength(3)
  expect(screen.getByText(/생활 예산 설정은 주중과 주말로/)).toBeInTheDocument()
 })
})
