import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Daily from './DailyScreen'
import { DataProvider } from '../../data/DataProvider'
import { createMockDataAccess } from '../../data/mock/createMockDataAccess'
import type { DailyBalanceCheck } from '../../data/MoneySheetDataAccess'
import { currentMonth, daysInMonth } from '../../utils/date'
function deferred<T>() {
 let resolve!: (value: T) => void
 const promise=new Promise<T>(done=>{ resolve=done })
 return {promise,resolve}
}
it('preserves desktop search and direction filter after switching to mobile and back', async () => {
 const api=createMockDataAccess({today:()=> '2026-11-17'})
 const base=await api.getDaily('2026-11-17')
 vi.spyOn(api,'getDaily').mockResolvedValue({...base, transactions:[
  {id:'1',date:'2026-11-17',time:'12:00',title:'점심',amount:100,direction:'expense',categoryId:null,completedOn:null},
  {id:'2',date:'2026-11-17',time:'12:00',title:'점심 환급',amount:100,direction:'income',categoryId:null,completedOn:null},
  {id:'3',date:'2026-11-17',time:'12:00',title:'저녁',amount:100,direction:'expense',categoryId:null,completedOn:null},
 ]})
 const ui=(desktop:boolean)=><DataProvider implementation={api}><Daily desktop={desktop} date="2026-11-17" go={()=>{}}/></DataProvider>
 const view=render(ui(true))
 await screen.findByText('점심 환급')
 fireEvent.change(screen.getByRole('textbox',{name:'내용 검색'}),{target:{value:'점심'}})
 fireEvent.click(screen.getByRole('button',{name:'지출'}))
 expect(screen.queryByText('점심 환급')).not.toBeInTheDocument()
 view.rerender(ui(false))
 expect(screen.queryByRole('textbox',{name:'내용 검색'})).not.toBeInTheDocument()
 view.rerender(ui(true))
 expect(screen.getByRole('textbox',{name:'내용 검색'})).toHaveValue('점심')
 expect(screen.getByRole('button',{name:'지출'})).toHaveAttribute('aria-pressed','true')
 expect(screen.getByText('점심')).toBeInTheDocument()
 expect(screen.queryByText('점심 환급')).not.toBeInTheDocument()
 expect(screen.queryByText('저녁')).not.toBeInTheDocument()
})

describe('Daily actual balance', () => {
 it('shows an already loaded account balance while the summary is still pending',async()=>{
  const api=createMockDataAccess({today:()=> '2026-11-17'});
  await api.saveBalanceCheck('2026-11-17',{actualBalance:123,locked:false});
  const late=deferred<Awaited<ReturnType<typeof api.getDaily>>>();
  const original=api.getDaily.bind(api);
  vi.spyOn(api,'getDaily').mockImplementationOnce(()=>late.promise);
  render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
  const field=await screen.findByLabelText('체크카드 계좌 잔액');
  await waitFor(()=>expect(field).toHaveValue('123'));
  expect(field).toHaveAttribute('aria-busy','false');
  expect(field).toBeDisabled();
  await act(async()=>late.resolve(await original('2026-11-17')));
  await waitFor(()=>expect(field).toBeEnabled());
 })
 it('preserves the just-saved amount when its refetch fails',async()=>{
  const api=createMockDataAccess({today:()=> '2026-11-17'});
  await api.saveBalanceCheck('2026-11-17',{actualBalance:100,locked:false});
  const original=api.getBalanceCheck.bind(api);
  vi.spyOn(api,'getBalanceCheck').mockImplementationOnce(original).mockRejectedValue(new Error('잔액 재조회 실패'));
  render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
  const field=await screen.findByLabelText('체크카드 계좌 잔액');
  await waitFor(()=>expect(field).toBeEnabled());
  fireEvent.change(field,{target:{value:'333'}});
  fireEvent.click(screen.getByRole('button',{name:'잔액 잠금'}));
  await screen.findByText('잔액 재조회 실패');
  expect(field).toHaveValue('333');
  expect(screen.getByRole('button',{name:'잔액 잠금 해제'})).toBeDisabled();
 })
 it('does not request a future account balance and shows a disabled explanation',async()=>{
  const api=createMockDataAccess({today:()=> '2026-11-17'});
  const load=vi.spyOn(api,'getBalanceCheck');
  render(<DataProvider implementation={api}><Daily date="2099-11-01" go={()=>{}}/></DataProvider>);
  await screen.findByText('미래 날짜의 체크카드 계좌 잔액은 조회하거나 입력할 수 없어요.');
  expect(screen.getByLabelText('체크카드 계좌 잔액')).toBeDisabled();
  expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveAttribute('aria-busy','false');
  expect(load).not.toHaveBeenCalled();
 })
 it.each([
  ['2026-11-01','이전 날짜','2026-10-31'],
  ['2026-01-01','이전 날짜','2025-12-31'],
  ['2024-03-01','이전 날짜','2024-02-29'],
  ['2024-02-29','다음 날짜','2024-03-01'],
 ])('moves %s through %s to %s', async (date,label,expected) => {
  const api=createMockDataAccess({today:()=> '2026-11-17'}), changeDate=vi.fn()
  render(<DataProvider implementation={api}><Daily date={date} go={()=>{}} changeDate={changeDate} /></DataProvider>)
  fireEvent.click(screen.getByRole('button',{name:label}))
  expect(changeDate).toHaveBeenCalledWith(expected)
 })
 it('prevents navigation into a future month', () => {
  const date=`${currentMonth()}-${daysInMonth(currentMonth())}`, changeDate=vi.fn()
  render(<DataProvider implementation={createMockDataAccess()}><Daily date={date} go={()=>{}} changeDate={changeDate} /></DataProvider>)
  expect(screen.getByRole('button',{name:'다음 날짜'})).toBeDisabled()
  fireEvent.click(screen.getByRole('button',{name:'다음 날짜'}))
  expect(changeDate).not.toHaveBeenCalled()
 })
 it('keeps navigation available after a summary query fails', async () => {
  const api=createMockDataAccess(), changeDate=vi.fn()
  vi.spyOn(api,'getDaily').mockRejectedValue(new Error('조회 실패'))
  render(<DataProvider implementation={api}><Daily date="2026-11-01" go={()=>{}} changeDate={changeDate} /></DataProvider>)
  await screen.findByText('조회 실패')
  fireEvent.click(screen.getByRole('button',{name:'이전 날짜'}))
  expect(changeDate).toHaveBeenCalledWith('2026-10-31')
 })
 it('syncs a same-date refetch when clean and preserves unsaved edits', async () => {
  const api=createMockDataAccess({today:()=> '2026-11-17'})
  await api.saveBalanceCheck('2026-11-17',{actualBalance:100,locked:false})
  const load=vi.spyOn(api,'getBalanceCheck')
  const ui=(refreshToken:number)=><DataProvider implementation={api} refreshToken={refreshToken}><Daily date="2026-11-17" go={()=>{}} /></DataProvider>
  const view=render(ui(0))
  const field=await screen.findByLabelText('체크카드 계좌 잔액')
  await waitFor(()=>expect(field).toHaveAttribute('aria-busy','false'))
  await waitFor(()=>expect(field).toHaveValue('100'))
  await api.saveBalanceCheck('2026-11-17',{actualBalance:200,locked:true})
  view.rerender(ui(1))
  await waitFor(()=>{ expect(load).toHaveBeenCalledTimes(2); expect(field).toHaveValue('200'); expect(field).toBeDisabled() })
  fireEvent.click(screen.getByRole('button',{name:'잔액 잠금 해제'}))
  await waitFor(()=>{ expect(load).toHaveBeenCalledTimes(3); expect(field).toBeEnabled() })
  fireEvent.change(field,{target:{value:'333'}})
  expect(field).toHaveValue('333')
  await api.saveBalanceCheck('2026-11-17',{actualBalance:444,locked:true})
  view.rerender(ui(2))
  await act(async()=>{})
  expect(load).toHaveBeenCalledTimes(3)
  expect(field).toBeEnabled()
  expect(field).toHaveValue('333')
  expect(screen.getByRole('button',{name:'잔액 잠금'})).toBeEnabled()
 })
 it('blocks a delayed refetch and ignores its response after changing dates', async () => {
  const api=createMockDataAccess({today:()=> '2026-11-17'})
  await api.saveBalanceCheck('2026-11-17',{actualBalance:100,locked:false})
  await api.saveBalanceCheck('2026-11-16',{actualBalance:200,locked:false})
  const load=vi.spyOn(api,'getBalanceCheck')
  const ui=(date:string,refreshToken:number)=><DataProvider implementation={api} refreshToken={refreshToken}><Daily date={date} go={()=>{}} /></DataProvider>
  const view=render(ui('2026-11-17',0))
  const field=await screen.findByLabelText('체크카드 계좌 잔액')
  await waitFor(()=>{expect(field).toHaveValue('100');expect(field).toBeEnabled()})
  const late=deferred<DailyBalanceCheck>()
  load.mockImplementationOnce(()=>late.promise)
  view.rerender(ui('2026-11-17',1))
  await waitFor(()=>expect(field).toBeDisabled())
  expect(screen.getByRole('button',{name:'잔액 잠금'})).toBeDisabled()
  view.rerender(ui('2026-11-16',1))
  await waitFor(()=>expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveValue('200'))
  await act(async()=>late.resolve({date:'2026-11-17',actualBalance:999,locked:true}))
  expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveValue('200')
  expect(screen.getByLabelText('체크카드 계좌 잔액')).toBeEnabled()
 })
 it('blocks edits during delayed saving and keeps the new date intact', async () => {
  const api=createMockDataAccess({today:()=> '2026-11-17'})
  await api.saveBalanceCheck('2026-11-17',{actualBalance:100,locked:false})
  await api.saveBalanceCheck('2026-11-16',{actualBalance:200,locked:false})
  const late=deferred<DailyBalanceCheck>()
  vi.spyOn(api,'saveBalanceCheck').mockImplementationOnce(()=>late.promise)
  const changeDate=vi.fn()
  const ui=(date:string)=><DataProvider implementation={api}><Daily date={date} go={()=>{}} changeDate={changeDate} /></DataProvider>
  const view=render(ui('2026-11-17'))
  const field=await screen.findByLabelText('체크카드 계좌 잔액')
  await waitFor(()=>{expect(field).toHaveValue('100');expect(field).toBeEnabled()})
  fireEvent.change(field,{target:{value:'333'}})
  fireEvent.click(screen.getByRole('button',{name:'잔액 잠금'}))
  await waitFor(()=>expect(field).toBeDisabled())
  expect(screen.getByRole('button',{name:'잔액 잠금'})).toBeDisabled()
  expect(screen.getByRole('button',{name:'이전 날짜'})).toBeDisabled()
  expect(screen.getByRole('button',{name:'다음 날짜'})).toBeDisabled()
  fireEvent.click(screen.getByRole('button',{name:'이전 날짜'}))
  expect(changeDate).not.toHaveBeenCalled()
  view.rerender(ui('2026-11-16'))
  await waitFor(()=>expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveValue('200'))
  expect(screen.getByLabelText('체크카드 계좌 잔액')).toBeDisabled()
  await act(async()=>late.resolve({date:'2026-11-17',actualBalance:333,locked:true}))
  await waitFor(()=>expect(screen.getByLabelText('체크카드 계좌 잔액')).toBeEnabled())
  expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveValue('200')
 })
 it('saves zero and lock state, preserves input on failure', async () => {
  const api=createMockDataAccess({today:()=> '2026-11-17'})
  const save=vi.spyOn(api,'saveBalanceCheck')
  const view=render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}} /></DataProvider>)
  const unlock=await screen.findByRole('button',{name:'잔액 잠금 해제'})
  await waitFor(()=>expect(unlock).toBeEnabled())
  fireEvent.click(unlock)
  const field=await screen.findByLabelText('체크카드 계좌 잔액')
  await waitFor(()=>expect(field).toHaveAttribute('aria-busy','false'))
  await waitFor(()=>expect(field).toBeEnabled())
  fireEvent.change(field,{target:{value:'0'}})
  save.mockRejectedValueOnce(new Error('저장 실패'))
  fireEvent.click(screen.getByRole('button',{name:'잔액 잠금'}))
  expect(await screen.findByText('저장 실패')).toBeInTheDocument()
  expect(field).toHaveValue('0')
  fireEvent.click(screen.getByRole('button',{name:'잔액 잠금'}))
  await waitFor(()=>expect(field).toBeDisabled())
  expect(await api.getBalanceCheck('2026-11-17')).toEqual({date:'2026-11-17',actualBalance:0,locked:true})
  expect((await api.getBalanceCheck('2026-11-16')).actualBalance).toBeNull()
  view.unmount()
  const next=render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}} /></DataProvider>)
  await waitFor(()=>expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveValue('0'))
  next.rerender(<DataProvider implementation={api}><Daily date="2026-11-16" go={()=>{}} /></DataProvider>)
  await waitFor(()=>expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveValue(''))
 })
})

it('formats a loaded and saved actual balance with commas while persisting a number',async()=>{
 const api=createMockDataAccess({today:()=> '2026-11-17'});
 await api.saveBalanceCheck('2026-11-17',{actualBalance:1234567,locked:false});
 const save=vi.spyOn(api,'saveBalanceCheck');
 render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
 const field=await screen.findByLabelText('체크카드 계좌 잔액');
 await waitFor(()=>{expect(field).toHaveValue('1,234,567');expect(field).toBeEnabled()});
 fireEvent.change(field,{target:{value:'2345678'}});
 fireEvent.click(screen.getByRole('button',{name:'잔액 잠금'}));
 await waitFor(()=>{expect(field).toHaveValue('2,345,678');expect(field).toBeDisabled()});
 expect(save).toHaveBeenCalledWith('2026-11-17',{actualBalance:2345678,locked:true});
})

it('marks Daily transaction, memo, and fixed-payment panels with distinct visual tones while keeping fixed remaining',async()=>{
 const api=createMockDataAccess({today:()=> '2026-11-17'});
 render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
 const transactionsPanel=screen.getByRole('button',{name:/^내역.*총 금액/}).closest('.mini-panel');
 const memosPanel=screen.getByRole('button',{name:'메모'}).closest('.mini-panel');
 const fixedPanel=screen.getByRole('button',{name:/^고정지출/}).closest('.fixed-panel');
 expect(transactionsPanel).toHaveAttribute('data-tone','transactions');
 expect(memosPanel).toHaveAttribute('data-tone','memos');
 expect(fixedPanel).toHaveAttribute('data-tone','fixed');
 await screen.findByTestId('monthly-fixed-remaining');
})

it.each([
 ['positive net', [{ id: '1', direction: 'income' as const, amount: 15000 }, { id: '2', direction: 'expense' as const, amount: 4000 }], '+11,000원'],
 ['negative net', [{ id: '1', direction: 'income' as const, amount: 3000 }, { id: '2', direction: 'expense' as const, amount: 8500 }], '-5,500원'],
 ['zero net', [{ id: '1', direction: 'income' as const, amount: 5000 }, { id: '2', direction: 'expense' as const, amount: 5000 }], '0원'],
 ['empty list', [], '0원'],
])('shows net transaction total (%s) excluding memos and fixed payments',async(_label,txs,expected)=>{
 const api=createMockDataAccess({today:()=> '2026-11-17'});
 const base=await api.getDaily('2026-11-17');
 vi.spyOn(api,'getDaily').mockResolvedValue({
  ...base,
  transactions:txs.map(t=>({id:t.id,date:'2026-11-17',time:'12:00',title:`tx-${t.id}`,amount:t.amount,direction:t.direction,categoryId:null,completedOn:null})),
  activeMemos:[{id:'m1',date:'2026-11-17',time:'12:00',title:'메모항목',amount:99000,direction:'expense',categoryId:null,completedOn:null}],
  payments:[{record:{id:'p1',date:'2026-11-17',time:'12:00',title:'월세',amount:500000,direction:'expense',categoryId:null,budgetItemId:'b1',completedOn:null},itemName:'월세',paid:500000,remaining:0,complete:true}],
 });
 render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
 const total=await screen.findByTestId('daily-transactions-total');
 await waitFor(()=>expect(total).toHaveTextContent(expected));
 expect(total.closest('.panel-heading')).toHaveTextContent('총 금액');
 const list=total.closest('.mini-panel')!.querySelector('.panel-scroll')!;
 expect(total.compareDocumentPosition(list)&Node.DOCUMENT_POSITION_FOLLOWING).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
})

it('collapses and restores Main balance card while persisting state in localStorage and keeping unsaved edits',async()=>{
 localStorage.clear();
 const api=createMockDataAccess({today:()=> '2026-11-17'});
 await api.saveBalanceCheck('2026-11-17',{actualBalance:null,locked:false});
 const view=render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
 const field=await screen.findByLabelText('체크카드 계좌 잔액');
 await waitFor(()=>expect(field).toBeEnabled());
 fireEvent.change(field,{target:{value:'45000'}});

 const collapseButton=screen.getByRole('button',{name:'계산 잔액 접기'});
 expect(collapseButton).toHaveAttribute('aria-expanded','true');
 fireEvent.click(collapseButton);

 const expandButton=screen.getByRole('button',{name:'계산 잔액 펼치기'});
 expect(expandButton).toHaveAttribute('aria-expanded','false');
 expect(screen.getByText('신용카드 사용')).toBeInTheDocument();
 expect(screen.queryByText('계산 잔액')).not.toBeInTheDocument();
 expect(document.getElementById('daily-balance-body')).toHaveAttribute('hidden');
 expect(localStorage.getItem('moneysheet:daily-balance-collapsed:v1')).toBe('true');

 fireEvent.click(expandButton);
 expect(screen.getByRole('button',{name:'계산 잔액 접기'})).toHaveAttribute('aria-expanded','true');
 expect(screen.getByText('계산 잔액')).toBeInTheDocument();
 expect(document.getElementById('daily-balance-body')).not.toHaveAttribute('hidden');
 expect(screen.getByLabelText('체크카드 계좌 잔액')).toHaveValue('45,000');
 expect(localStorage.getItem('moneysheet:daily-balance-collapsed:v1')).toBe('false');

 fireEvent.click(screen.getByRole('button',{name:'계산 잔액 접기'}));
 view.unmount();

 render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
 expect(screen.getByRole('button',{name:'계산 잔액 펼치기'})).toHaveAttribute('aria-expanded','false');
 expect(document.getElementById('daily-balance-body')).toHaveAttribute('hidden');
 localStorage.clear();
})

it('displays payment method name on Daily fixed payments and shows 미지정 for legacy null',async()=>{
 const api=createMockDataAccess({today:()=> '2026-11-17'});
 const base=await api.getDaily('2026-11-17');
 vi.spyOn(api,'getDaily').mockResolvedValue({
  ...base,
  payments:[
   {record:{id:'p1',date:'2026-11-17',time:'12:00',title:'월세',amount:500000,direction:'expense',categoryId:null,budgetItemId:'b1',paymentMethodId:'1',completedOn:null},itemName:'월세',paid:500000,remaining:0,complete:true},
   {record:{id:'p2',date:'2026-11-17',time:'12:00',title:'보험',amount:30000,direction:'expense',categoryId:null,budgetItemId:'b2',paymentMethodId:null,completedOn:null},itemName:'보험',paid:30000,remaining:10000,complete:false},
  ],
 });
 render(<DataProvider implementation={api}><Daily date="2026-11-17" go={()=>{}}/></DataProvider>);
 expect(await screen.findByText(/지급 완료 · 신용카드/)).toBeInTheDocument();
 expect(screen.getByText(/잔여 10,000원 · 미지정/)).toBeInTheDocument();
})

it('shows payment-method loading and failure with retry before displaying a resolved name', async () => {
 const api=createMockDataAccess({today:()=> '2026-11-17'})
 const summary=await api.getDaily('2026-11-17')
 const record={id:'999',date:'2026-11-17',time:'12:00',title:'지급',amount:100,direction:'expense' as const,categoryId:null,completedOn:null,paymentMethodId:'1',budgetItemId:'1'}
 vi.spyOn(api,'getDaily').mockResolvedValue({...summary,payments:[{record,itemName:'조회 테스트',paid:100,remaining:100,complete:false}]})
 let reject!:(error:Error)=>void
 const load=vi.spyOn(api,'getPaymentMethods').mockImplementationOnce(()=>new Promise((_,fail)=>{reject=fail}))
 render(<DataProvider implementation={api}><Daily date="2026-11-17" go={vi.fn()}/></DataProvider>)
 await screen.findByText(/결제수단 불러오는 중/)
 await act(async()=>reject(new Error('방법 조회 실패')))
 expect(await screen.findByRole('alert')).toHaveTextContent('방법 조회 실패')
 expect(screen.getByText(/결제수단 확인 실패/)).toBeInTheDocument()
 fireEvent.click(screen.getByRole('button',{name:'다시 불러오기'}))
 await screen.findByText(/신용카드/)
 expect(load).toHaveBeenCalledTimes(2)
})
