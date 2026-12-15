import {mockDialog} from '../../test/mockDialog'
import {BackNavigation} from '../../navigation/BackNavigation'
import {OnboardingProvider} from '../onboarding/OnboardingProvider'
import { selectChoice } from '../../test/selectChoice'
import { openDaily, openPayment, backToDaily, backToFixed, finishSetup } from '../../test/budgetSetupFlow'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import { currentMonth } from '../../utils/date'
import BudgetSetupScreen from './BudgetSetupScreen'

mockDialog()
function start(copied=false) {
 const api=createMockDataAccess(),done=vi.fn(),cancel=vi.fn()
 api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:copied?'2026-10':null,items:copied?[{id:'51',name:'월세',categoryId:null,amount:10000}]:[],livingBudgetStartDate:currentMonth()+'-01',livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}})
 api.setupBudget=vi.fn().mockResolvedValue({})
 render(<DataProvider implementation={api}><BudgetSetupScreen month={currentMonth()} onDone={done} onCancel={cancel}/></DataProvider>)
 return {api,done,cancel}
}
const next=()=>fireEvent.click(screen.getByRole('button',{name:'다음'}))
it.each(['2000-01','2999-01'])('allows leaving read-only month %s without preparing or saving',async month=>{
 const api=createMockDataAccess(),cancel=vi.fn();api.prepareBudget=vi.fn();api.setupBudget=vi.fn()
 render(<DataProvider implementation={api}><BudgetSetupScreen month={month} onDone={vi.fn()} onCancel={cancel}/></DataProvider>)
 expect(await screen.findByRole('alert')).toHaveTextContent('현재 월만')
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 expect(cancel).toHaveBeenCalledOnce();expect(api.prepareBudget).not.toHaveBeenCalled();expect(api.setupBudget).not.toHaveBeenCalled()
})
it('walks target, daily plan and payment in order without saving and preserves all inputs',async()=>{
 const {api}=start(true)
 await screen.findByRole('button',{name:'다음'})
 fireEvent.change(screen.getByLabelText('예산 금액'),{target:{value:'12345'}})
 next();expect(screen.getByRole('main',{name:'생활 예산 입력'})).toBeVisible()
 expect(screen.queryByRole('radio')).not.toBeInTheDocument()
 openDaily();expect(screen.getByRole('main',{name:'하루 예산 추천'})).toBeVisible()
 fireEvent.change(screen.getByLabelText('월 ~ 금 하루 예산'),{target:{value:'11000'}})
 openPayment();expect(screen.getByRole('main',{name:'예산 분배 방식'})).toBeVisible()
 expect(screen.queryByRole('radio',{checked:true})).not.toBeInTheDocument()
 expect(screen.getByRole('button',{name:'다음'})).toBeDisabled()
 fireEvent.submit(screen.getByRole('button',{name:'다음'}).closest('form')!)
 expect(screen.getByRole('main',{name:'예산 분배 방식'})).toBeVisible()
 fireEvent.click(screen.getByRole('radio',{name:/월초에 한 번에 생활 예산을 전부 입금/}))
 backToFixed();expect(screen.getByLabelText('예산 금액')).toHaveValue('12,345')
 next();openDaily();expect(screen.getByLabelText('월 ~ 금 하루 예산')).toHaveValue('11,000')
 openPayment();expect(screen.getByRole('radio',{name:/월초에 한 번에 생활 예산을 전부 입금/})).toBeChecked()
 expect(api.prepareBudget).toHaveBeenCalledOnce();expect(api.setupBudget).not.toHaveBeenCalled()
})
it('validates fixed rows but allows no fixed costs',async()=>{
 const {api}=start();await screen.findByRole('button',{name:'다음'})
 fireEvent.click(screen.getByRole('button',{name:'+ 고정비 추가'}));next()
 expect(screen.getByRole('alert')).toHaveTextContent('항목')
 fireEvent.change(screen.getByLabelText('항목명'),{target:{value:'월세'}})
 fireEvent.change(screen.getByLabelText('예산 금액'),{target:{value:'0'}});next()
 expect(screen.getByRole('region',{name:'고정비 설정'})).toBeVisible()
 fireEvent.click(screen.getByRole('button',{name:'항목 삭제'}));next()
 expect(screen.getByRole('main',{name:'생활 예산 입력'})).toBeVisible();expect(api.setupBudget).not.toHaveBeenCalled()
})
it('submits only after the payment choice and keeps the existing setup API contract',async()=>{
 const {api,done}=start();const button=await screen.findByRole('button',{name:'다음'})
 fireEvent.submit(button.closest('form')!)
 openDaily()
 for(const name of ['월 ~ 금 하루 예산','토요일 하루 예산','일요일 하루 예산']) fireEvent.change(screen.getByLabelText(name),{target:{value:'11000'}})
 openPayment();expect(api.setupBudget).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('radio',{name:/세 번에 나누어/}));next()
 fireEvent.change(screen.getByLabelText('생활 예산 시작일'),{target:{value:currentMonth()+'-02'}})
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}))
 fireEvent.click(screen.getByRole('radio',{name:/월초에 한 번에 생활 예산을 전부 입금/}))
 next();expect(screen.getByRole('main',{name:'예산 입금 안내'})).toBeVisible()
 expect(screen.queryByLabelText('생활 예산 시작일')).not.toBeInTheDocument()
 expect(api.setupBudget).not.toHaveBeenCalled()
 finishSetup();await waitFor(()=>expect(done).toHaveBeenCalledWith(true))
 expect(api.setupBudget).toHaveBeenCalledExactlyOnceWith(currentMonth(),{items:[],livingBudgetStartDate:currentMonth()+'-01',livingBudget:{paymentMode:'monthStart',weekday:11000,saturday:11000,sunday:11000}})
})
it('blocks back and duplicate submits while saving and retains copied IDs after failure',async()=>{
 const {api,cancel}=start(true);await screen.findByRole('button',{name:'다음'});next();openDaily()
 let reject!:(error:Error)=>void
 api.setupBudget=vi.fn(()=>new Promise<Awaited<ReturnType<typeof api.setupBudget>>>((_,fail)=>{reject=fail}))
 finishSetup()
 expect(await screen.findByRole('button',{name:'저장 중…'})).toBeDisabled()
 expect(screen.getByRole('button',{name:'뒤로가기'})).toBeDisabled()
 fireEvent.click(screen.getByRole('button',{name:'저장 중…'}));expect(api.setupBudget).toHaveBeenCalledOnce()
 expect(cancel).not.toHaveBeenCalled()
 await act(async()=>reject(new Error('저장 실패')))
 expect(screen.getByRole('alert')).toHaveTextContent('저장 실패')
 backToFixed();expect(screen.getByLabelText('항목명')).toHaveValue('월세')
 expect(api.setupBudget).toHaveBeenCalledWith(currentMonth(),expect.objectContaining({items:[{id:'51',name:'월세',categoryId:null,amount:10000}]}))
})
it('keeps an unfinished inline category when visiting the target page and going back',async()=>{
 const {api}=start(true);const select=await screen.findByRole('combobox',{name:/^카테고리/})
 await waitFor(()=>expect(select).toBeEnabled());selectChoice(select,'__add__')
 fireEvent.change(screen.getByLabelText('새 카테고리 이름'),{target:{value:'직접 입력 중'}})
 next();backToFixed()
 expect(screen.getByLabelText('새 카테고리 이름')).toHaveValue('직접 입력 중');expect(api.setupBudget).not.toHaveBeenCalled()
})
it('returns through the detailed pages before cancelling the fixed-cost page',async()=>{
 const {cancel}=start();await screen.findByRole('button',{name:'다음'});next();openDaily();openPayment()
 backToFixed();expect(cancel).not.toHaveBeenCalled();expect(screen.getByRole('region',{name:'고정비 설정'})).toBeVisible()
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}));expect(cancel).toHaveBeenCalledOnce()
})

it('returns onboarding detailed setup to the choice and keeps fixed and daily drafts on reentry',async()=>{
 const id='back-setup-135';localStorage.removeItem(`moneysheet:onboarding:v1:${id}`);localStorage.removeItem(`moneysheet:onboarding:v1:${id}:welcome`)
 const api=createMockDataAccess(),cancel=vi.fn(),done=vi.fn()
 api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:null,items:[],livingBudgetStartDate:currentMonth()+'-01',livingBudget:{paymentMode:'threeInstallments',weekday:null,saturday:null,sunday:null}})
 api.setupBudget=vi.fn()
 render(<DataProvider implementation={api}><OnboardingProvider userId={id}><BackNavigation root busy={false} onHome={vi.fn()}><BudgetSetupScreen month={currentMonth()} onDone={done} onCancel={cancel}/></BackNavigation></OnboardingProvider></DataProvider>)
 fireEvent.click(await screen.findByRole('button',{name:'예산 상세 설정'}))
 expect(screen.getByRole('heading',{name:/매월 일정하게 나가는/})).toHaveFocus()
 fireEvent.click(screen.getByRole('button',{name:'+ 고정비 추가'}));fireEvent.change(screen.getByLabelText('항목명'),{target:{value:'월세'}});fireEvent.change(screen.getByLabelText('예산 금액'),{target:{value:'100000'}})
 next();fireEvent.change(screen.getByRole('textbox',{name:'한 달 생활 예산을 적어주세요'}),{target:{value:'330000'}});next()
 fireEvent.change(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'}),{target:{value:'12000'}})
 backToFixed();act(()=>window.dispatchEvent(new PopStateEvent('popstate')))
 expect(screen.getByRole('button',{name:'빠른 시작'})).toHaveFocus();expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'예산 상세 설정'}));expect(screen.getByLabelText('항목명')).toHaveValue('월세');next();next()
 expect(screen.getByRole('textbox',{name:'월 ~ 금 하루 예산'})).toHaveValue('12,000')
 expect(api.prepareBudget).toHaveBeenCalledOnce();expect(api.setupBudget).not.toHaveBeenCalled();expect(done).not.toHaveBeenCalled();expect(cancel).not.toHaveBeenCalled()
})

it('uses the original cancel destination for an existing user instead of showing onboarding choices',async()=>{
 const id='back-monthly-135';localStorage.setItem(`moneysheet:onboarding:v1:${id}`,'done')
 const api=createMockDataAccess(),cancel=vi.fn()
 api.prepareBudget=vi.fn().mockResolvedValue({month:currentMonth(),status:'draft',livingBudgetStartDateEditable:true,copiedFromMonth:'2026-10',items:[],livingBudgetStartDate:currentMonth()+'-01',livingBudget:{paymentMode:'monthStart',weekday:11000,saturday:11000,sunday:11000}})
 render(<DataProvider implementation={api}><OnboardingProvider userId={id}><BudgetSetupScreen month={currentMonth()} onDone={vi.fn()} onCancel={cancel}/></OnboardingProvider></DataProvider>)
 await screen.findByRole('button',{name:'다음'});await waitFor(()=>expect(api.prepareBudget).toHaveBeenCalledOnce())
 fireEvent.click(screen.getByRole('button',{name:'뒤로가기'}));expect(cancel).toHaveBeenCalledOnce();expect(screen.queryByRole('button',{name:'빠른 시작'})).not.toBeInTheDocument()
})
