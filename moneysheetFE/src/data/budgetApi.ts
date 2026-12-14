import { readLivingBudgetStartDate } from './livingBudgetStartDate'
import { ApiError, httpClient, type HttpClient } from '../api/httpClient'
import type { CreateOptions } from './writeAttempt'
import type { BudgetItem, BudgetItemInput, Category, CategoryInput, LivingBudget } from './models'
import type { BudgetSummary, CategoryQuery } from './MoneySheetDataAccess'

export type DraftItem = { id: string | null; name: string; categoryId: string | null; amount: number | null }
export type BudgetPreparation = { month: string; status: 'draft' | 'ready'; copiedFromMonth: string | null; items: DraftItem[]; livingBudget: LivingBudget; livingBudgetStartDate: string; livingBudgetStartDateEditable: boolean }
export type BudgetSetupInput = { items: DraftItem[]; livingBudget: LivingBudget; livingBudgetStartDate: string }
const protocol = () => new ApiError(0, 'PROTOCOL', '서버 예산 응답을 확인하지 못했어요.')
const object = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw protocol(); return v as Record<string, unknown> }
const id = (v: unknown): string => { if (typeof v !== 'string' || !/^[1-9][0-9]{0,18}$/.test(v) || BigInt(v) > 9223372036854775807n) throw protocol(); return v }
const money = (v: unknown): number => { if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 1 || v > 9999999999) throw protocol(); return v }
const total = (v: unknown): number => { if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) throw protocol(); return v }
const name = (v: unknown): string => { if (typeof v !== 'string' || !v.trim() || [...v].length > 100) throw protocol(); return v }
const month = (v: string) => { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) throw new ApiError(400, 'VALIDATION', '조회할 월을 확인해 주세요.'); return v }
function livingBudget(v: unknown, draft = false): LivingBudget {
 const d=object(v)
 if ((d.paymentMode!=='threeInstallments'&&d.paymentMode!=='monthStart')) throw protocol()
 const values=[d.weekday,d.saturday,d.sunday]
 if(!values.every(value=>value===null) && !values.every(value=>typeof value==='number'&&value>=1)) throw protocol()
 if(!draft && values.some(value=>value===null)) throw protocol()
 return {paymentMode:d.paymentMode,weekday:d.weekday===null?null:money(d.weekday),saturday:d.saturday===null?null:money(d.saturday),sunday:d.sunday===null?null:money(d.sunday)}
}
function item(v: unknown): BudgetItem { const d = object(v); return { id: id(d.id), name: name(d.name), categoryId: d.categoryId === null ? null : id(d.categoryId), amount: money(d.amount) } }
function summary(v: unknown, expectedMonth: string): BudgetSummary {
  const d = object(v); const f = object(d.livingBudgetSummary)
  if (d.month !== expectedMonth || d.status !== 'ready' || !Array.isArray(d.items) || !Array.isArray(f.installments) || f.installments.length !== 3) throw protocol()
  return { livingBudgetStartDate:readLivingBudgetStartDate(d.livingBudgetStartDate,expectedMonth),month: expectedMonth, livingBudget: livingBudget(d.livingBudget), fixedTotal: total(d.fixedTotal), livingBudgetSummary: { total: total(f.total), installments: f.installments.map(total) }, items: d.items.map(value => {
    const row = object(value)
    if (typeof row.complete !== 'boolean') throw protocol()
    return { ...item(row), paid: total(row.paid), remaining: total(row.remaining), complete: row.complete }
  }) }
}
function category(v: unknown): Category {
  const d = object(v)
  if (d.scope !== 'fixedBudget' && d.scope !== 'mainTransaction') throw protocol()
  if ((d.scope === 'fixedBudget' && d.direction !== null) || (d.scope === 'mainTransaction' && d.direction !== 'income' && d.direction !== 'expense')) throw protocol()
  return { id: id(d.id), name: name(d.name), scope: d.scope, ...(d.direction === null ? {} : { direction: d.direction as 'income' | 'expense' }) }
}
export function createBudgetApi(client: HttpClient = httpClient) {
  const base = (m: string) => `/months/${month(m)}`
  const input = (value: BudgetItemInput) => ({ name: value.name, categoryId: value.categoryId, amount: value.amount })
  return {
    async prepareBudget(m: string): Promise<BudgetPreparation> {
      const d = object(await client.post(`${base(m)}/budget-preparation`))
      if (d.month !== m || (d.status !== 'draft' && d.status !== 'ready') || !Array.isArray(d.items) || (d.copiedFromMonth !== null && (typeof d.copiedFromMonth !== 'string' || month(d.copiedFromMonth) !== d.copiedFromMonth))) throw protocol()

      if(typeof d.livingBudgetStartDateEditable!=='boolean'||(d.status==='ready'&&d.livingBudgetStartDateEditable))throw protocol()
      return { livingBudgetStartDate:readLivingBudgetStartDate(d.livingBudgetStartDate,m),livingBudgetStartDateEditable:d.livingBudgetStartDateEditable,month: m, status: d.status, copiedFromMonth: d.copiedFromMonth as string | null,
        items: d.items.map(value => { const row = object(value); return { id: row.id === null ? null : id(row.id), name: name(row.name), categoryId: row.categoryId === null ? null : id(row.categoryId), amount: row.amount === null ? null : money(row.amount) } }),
        livingBudget: livingBudget(d.livingBudget,d.status==='draft') }
    },
    async setupBudget(m: string, value: BudgetSetupInput) { return summary(await client.put(`${base(m)}/budget-setup`, value), m) },
    async getBudget(m: string) { return summary(await client.get(`${base(m)}/budget`), m) },
    async updateLivingBudget(m: string, value: LivingBudget) { return summary(await client.put(`${base(m)}/living-budget`, value), m) },
    async createBudgetItem(m: string, value: BudgetItemInput, options?: CreateOptions) { return item(await client.post(`${base(m)}/budget-items`, input(value), options)) },
    async updateBudgetItem(m: string, key: string, value: BudgetItemInput) { return item(await client.put(`${base(m)}/budget-items/${id(key)}`, input(value))) },
    async deleteBudgetItem(m: string, key: string) { await client.delete(`${base(m)}/budget-items/${id(key)}`) },
    async getCategories(query: CategoryQuery = {}) {
      const params = new URLSearchParams()
      if (query.scope) params.set('scope', query.scope)
      if (query.direction) params.set('direction', query.direction)
      const d = object(await client.get(`/categories${params.size ? '?' + params.toString() : ''}`))
      if (!Array.isArray(d.items)) throw protocol()
      return d.items.map(category)
    },
    async createCategory(value: CategoryInput) { return category(await client.post('/categories', { ...value, direction: value.direction ?? null })) },
    async updateCategory(key: string, value: { name: string }) { return category(await client.patch(`/categories/${id(key)}`, { name: value.name })) },
    async deleteCategory(key: string) { await client.delete(`/categories/${id(key)}`) },
  }
}
