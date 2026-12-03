import type { MonthlySummary } from './MoneySheetDataAccess'
import type { Direction } from './models'
export type AnalysisMonth = Readonly<{ month: string; status: 'draft' | 'ready' }>
export type AnalysisGroup = Readonly<{ id: string | null; name: string; amount: number }>
export type TransactionGrouping = 'category' | 'paymentMethod'
export type FixedGrouping = 'budgetItem' | 'paymentMethod'
export type MonthAnalysis = Readonly<{ month: string; budgetSummary: MonthlySummary; paymentUsage: Readonly<{ transactionExpense: number; fixedPaid: number; total: number; rows: readonly AnalysisGroup[] }> }>
export type TransactionAnalysis = Readonly<{ month: string; direction: Direction; groupBy: TransactionGrouping; total: number; rows: readonly AnalysisGroup[] }>
export type FixedAnalysisRow = AnalysisGroup & Readonly<{ budget: number | null; remaining: number | null }>
export type FixedAnalysis = Readonly<{ month: string; groupBy: FixedGrouping; budgetTotal: number; paidTotal: number; remainingTotal: number; rows: readonly FixedAnalysisRow[] }>
export interface AnalysisDataAccess {
 getAnalysisMonths(): Promise<readonly AnalysisMonth[]>
 getMonthAnalysis(month: string): Promise<MonthAnalysis>
 getTransactionAnalysis(month: string, direction: Direction, groupBy: TransactionGrouping): Promise<TransactionAnalysis>
 getFixedAnalysis(month: string, groupBy: FixedGrouping): Promise<FixedAnalysis>
}
