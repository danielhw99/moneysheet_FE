import type { Category, RecordStore, MoneyRecord, BudgetItem, PaymentMethod, UserProfile } from '../models'

export const initialPaymentMethods: PaymentMethod[] = [
  { id: '1', name: '신용카드', direction: 'expense' },
  { id: '2', name: '체크카드', direction: 'expense' },
  { id: '3', name: '현금', direction: 'expense' },
  { id: '4', name: '체크카드', direction: 'income' },
  { id: '5', name: '계좌이체', direction: 'income' },
  { id: '6', name: '현금', direction: 'income' },
]

export const initialCategories: Category[] = [
  ...[['housing', '주거'], ['phone', '통신'], ['subscription', '구독'], ['insurance', '보험'], ['allowance', '여유비']].map(([id, name]) => ({ id, name, scope: 'fixedBudget' as const })),
  ...[['livingBudget', '식비'], ['living', '생활'], ['transport', '교통']].map(([id, name]) => ({ id, name, scope: 'mainTransaction' as const, direction: 'expense' as const })),
  ...[['pocket', '용돈'], ['resale', '중고거래'], ['other', '기타']].map(([id, name]) => ({ id, name, scope: 'mainTransaction' as const, direction: 'income' as const })),
]
export const initialRecords = (month: string): RecordStore => {
  const record = (id: string, title: string, amount: number, categoryId: string | null = null, date = '2026-10-02'): MoneyRecord => ({ id, date, time: '10:30', title, amount: Math.abs(amount), direction: amount > 0 ? 'income' : 'expense', categoryId, completedOn: null })
  return {
    transactions: [record('salad', '점심 · 샐러드', -11000, 'livingBudget'), record('store', '편의점', -4500, 'living'), record('resale', '중고거래 입금', 20000, 'resale')],
    memos: [record('friends', '친구 정산', -45000), record('youtube', '유튜브 보전금', -14900), record('gift', '아빠 용돈', 50000)],
    'fixed-pay': [
      { ...record('rent-payment', '월세', 600000, null, month + '-02'), direction: 'expense', budgetItemId: 'rent' },
      { ...record('phone-payment', '휴대폰 요금', 59000, null, month + '-02'), direction: 'expense', budgetItemId: 'phone' },
    ],
    income: [record('salary', '급여', 3600000), record('side-income', '부수입', 400000, null, '2026-10-03')],
    extra: [record('travel', '여행 적금', -50000), record('occasion', '경조사', -20000, null, '2026-10-03')],
  }
}

export const initialBudget = (): { fixed: BudgetItem[] } => ({
  fixed: [
    { id: 'rent', name: '월세', categoryId: 'housing', amount: 800000 },
    { id: 'phone', name: '휴대폰 요금', categoryId: 'phone', amount: 59000 },
    { id: 'subscription', name: '구독 서비스', categoryId: 'subscription', amount: 12900 },
    { id: 'insurance', name: '보험료', categoryId: 'insurance', amount: 80000 },
  ],
})

export { defaultLivingBudget as initialLivingBudget } from './rules'
export const demoProfile: UserProfile = { id: 'demo-user', nickname: '김모니', email: 'money@example.com' }
