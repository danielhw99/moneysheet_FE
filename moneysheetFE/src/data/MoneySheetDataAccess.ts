import type { AnalysisDataAccess } from './analysisModels'
import type { BudgetItem, BudgetItemInput, Category, CategoryInput, LivingBudget, ListKind, MoneyRecord, PaymentMethod, PaymentMethodInput, RecordDraft, UserProfile } from './models'

// FE integration contract only. HTTP URLs, transport DTOs and authentication are not specified here.
export type BudgetItemSummary = Readonly<BudgetItem & { paid: number; remaining: number; complete: boolean }>
export type LivingBudgetSummary = Readonly<{ total: number; installments: readonly number[] }>
export type BudgetSummary = Readonly<{
  month: string; livingBudgetStartDate: string; items: readonly BudgetItemSummary[]; livingBudget: Readonly<LivingBudget>;
  fixedTotal: number; livingBudgetSummary: LivingBudgetSummary;
}>
export type DailyPaymentSummary = Readonly<{ record: Readonly<MoneyRecord>; itemName: string; paid: number; remaining: number; complete: boolean }>
export type DailySummary = Readonly<{
  livingBudgetStartDate: string; date: string; mainBalance: number; freeBalance: number; livingBudgetAmount: number;
  carryoverFreeBalance: number; availableBeforeSpending: number; remainingLivingBudget: number;
  expenseTotal: number; incomeTotal: number;
  transactions: readonly Readonly<MoneyRecord>[]; activeMemos: readonly Readonly<MoneyRecord>[];
  payments: readonly DailyPaymentSummary[];
}>
export type MonthlySummary = Readonly<{
  livingBudgetStartDate: string; month: string; income: number; extra: number; fixedBudget: number; livingBudgetAmount: number;
  basicTotal: number; totalExpense: number; net: number;
}>
export type RecordQuery = { kind: ListKind; memoStatus?: 'pending' | 'completed'; cursor?: string; limit?: number } & ({ date: string; month?: never } | { month: string; date?: never })
export type RecordsSummary = Readonly<{ rows: readonly Readonly<MoneyRecord>[]; nextCursor: string | null; expenseTotal: number; incomeTotal: number; pendingMemoTotal: number; total: number }>
export type HomeDayEntry = Readonly<{ kind: 'fixed' | 'transaction' | 'free' | 'memo'; label: string } & ({ amount: number; count?: never } | { count: number; amount?: never })>
export type HomeSummary = Readonly<{
  livingBudgetStartDate: string;
  month: string;
  asOfDate: string;
  source: 'records';
  days: Readonly<Record<number, Readonly<{ entries: readonly HomeDayEntry[] }>>>;
  expense: number; freeBalance: number;
}>
export type CategoryQuery = { scope?: Category['scope']; direction?: Category['direction'] }
export type RecordWrite = { kind: ListKind; managementMonth: string; input: RecordDraft }

export type DailyBalanceCheck = Readonly<{ date: string; actualBalance: number | null; locked: boolean }>
export interface MoneySheetDataAccess extends AnalysisDataAccess {
  getBalanceCheck(date: string): Promise<DailyBalanceCheck>
  saveBalanceCheck(date: string, input: { actualBalance: number | null; locked: boolean }): Promise<DailyBalanceCheck>
  prepareBudget(month: string): Promise<import('./budgetApi').BudgetPreparation>
  setupBudget(month: string, input: import('./budgetApi').BudgetSetupInput): Promise<BudgetSummary>
  getBudget(month: string): Promise<BudgetSummary>
  updateLivingBudget(month: string, input: LivingBudget): Promise<BudgetSummary>
  createBudgetItem(month: string, input: BudgetItemInput, options?: import('./writeAttempt').CreateOptions): Promise<Readonly<BudgetItem>>
  updateBudgetItem(month: string, id: string, input: BudgetItemInput): Promise<Readonly<BudgetItem>>
  deleteBudgetItem(month: string, id: string): Promise<void>
  getCategories(query?: CategoryQuery): Promise<readonly Readonly<Category>[]>
  createCategory(input: CategoryInput): Promise<Readonly<Category>>
  updateCategory(id: string, input: { name: string }): Promise<Readonly<Category>>
  deleteCategory(id: string): Promise<void>
  deletePaymentMethod(id: string): Promise<void>
  getPaymentMethods(direction?: 'income' | 'expense'): Promise<readonly Readonly<PaymentMethod>[]>
  createPaymentMethod(input: PaymentMethodInput): Promise<Readonly<PaymentMethod>>
  updatePaymentMethod(id: string, input: PaymentMethodInput): Promise<Readonly<PaymentMethod>>
  getRecords(query: RecordQuery): Promise<RecordsSummary>
  getRecord(kind: ListKind, month: string, id: string): Promise<Readonly<MoneyRecord>>
  createRecord(request: RecordWrite, options?: import('./writeAttempt').CreateOptions): Promise<Readonly<MoneyRecord>>
  updateRecord(id: string, request: RecordWrite): Promise<Readonly<MoneyRecord>>
  deleteRecord(kind: ListKind, month: string, id: string): Promise<void>
  completeMemo(month: string, id: string, completedOn: string): Promise<Readonly<MoneyRecord>>
  cancelMemoCompletion(month: string, id: string): Promise<Readonly<MoneyRecord>>
  getDaily(date: string): Promise<DailySummary>
  getMonthly(month: string): Promise<MonthlySummary>
  getHome(month: string): Promise<HomeSummary>
  getProfile(): Promise<Readonly<UserProfile>>
}

export type DataAccessErrorCode = 'VALIDATION' | 'NOT_FOUND' | 'BUDGET_READ_ONLY' | 'REFERENCED' | 'CONFLICT'
export class DataAccessError extends Error {
  constructor(public readonly code: DataAccessErrorCode, message: string) {
    super(message)
    this.name = 'DataAccessError'
  }
}
