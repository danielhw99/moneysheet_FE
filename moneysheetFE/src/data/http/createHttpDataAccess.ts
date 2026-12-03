import { createAnalysisApi } from '../analysisApi'
import { httpClient, type HttpClient } from '../../api/httpClient'
import { createAuthApi } from '../../features/auth/authApi'
import { createSummaryApi } from '../summaryApi'
import { createRecordApi } from '../recordApi'
import { createBudgetApi } from '../budgetApi'
import { createBalanceCheckApi } from '../balanceCheckApi'
import { createPaymentMethodApi } from '../paymentMethodApi'
import type { MoneySheetDataAccess } from '../MoneySheetDataAccess'

export function createHttpDataAccess(client: HttpClient = httpClient): MoneySheetDataAccess {
  return {
    ...createAnalysisApi(client),
    ...createBalanceCheckApi(client),
    ...createBudgetApi(client),
    ...createPaymentMethodApi(client),
    getProfile: () => createAuthApi(client).me(),
    ...createRecordApi(client),
    ...createSummaryApi(client),
  }
}
