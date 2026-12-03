import { httpClient, type HttpClient } from '../api/httpClient'
import type { PaymentMethod, PaymentMethodInput } from './models'
import { array, id, inputId, invalid, object, protocol, text } from './apiValidation'

function readPaymentMethod(value: unknown): PaymentMethod {
  const row = object(value)
  return { id: id(row.id), name: text(row.name, 100) }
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
    async getPaymentMethods(): Promise<readonly Readonly<PaymentMethod>[]> {
      const response = object(await client.get('/payment-methods'))
      return array(response.items).map(readPaymentMethod)
    },
    async createPaymentMethod(input: PaymentMethodInput): Promise<Readonly<PaymentMethod>> {
      const name = validatePaymentMethodName(input.name)
      return readPaymentMethod(await client.post('/payment-methods', { name }))
    },
    async updatePaymentMethod(key: string, input: PaymentMethodInput): Promise<Readonly<PaymentMethod>> {
      const name = validatePaymentMethodName(input.name)
      return readPaymentMethod(await client.patch(`/payment-methods/${inputId(key)}`, { name }))
    },
  }
}
