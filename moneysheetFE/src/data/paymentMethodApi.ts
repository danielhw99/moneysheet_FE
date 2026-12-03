import { httpClient, type HttpClient } from '../api/httpClient'
import type { PaymentMethod, PaymentMethodInput } from './models'
import { array, id, inputId, invalid, object, protocol, text } from './apiValidation'

function readPaymentMethod(value: unknown): PaymentMethod {
  const row = object(value)
  if (row.direction !== 'income' && row.direction !== 'expense') return protocol()
  return { id: id(row.id), name: text(row.name, 100), direction: row.direction }
}

function validatePaymentMethodName(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed || [...trimmed].length > 100) return invalid('결제수단 이름은 1~100자로 입력해 주세요.')
  return trimmed
}

export function createPaymentMethodApi(client: HttpClient = httpClient) {
  return {
    async deletePaymentMethod(key: string): Promise<void> {
      await client.delete(`/payment-methods/${inputId(key)}`)
    },
    async getPaymentMethods(direction: 'income' | 'expense' = 'expense'): Promise<readonly Readonly<PaymentMethod>[]> {
      if (direction !== 'income' && direction !== 'expense') return invalid()
      const response = object(await client.get(`/payment-methods?direction=${direction}`))
      const rows = array(response.items).map(readPaymentMethod)
      if (rows.some(row => row.direction !== direction)) return protocol()
      return rows
    },
    async createPaymentMethod(input: PaymentMethodInput): Promise<Readonly<PaymentMethod>> {
      if (input.direction !== undefined && input.direction !== 'income' && input.direction !== 'expense') return invalid()
      const name = validatePaymentMethodName(input.name)
      return readPaymentMethod(await client.post('/payment-methods', { name, direction: input.direction ?? 'expense' }))
    },
    async updatePaymentMethod(key: string, input: PaymentMethodInput): Promise<Readonly<PaymentMethod>> {
      const name = validatePaymentMethodName(input.name)
      return readPaymentMethod(await client.patch(`/payment-methods/${inputId(key)}`, { name }))
    },
  }
}
