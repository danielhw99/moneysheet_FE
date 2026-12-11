export type PublicLegalPage = 'privacy' | 'terms' | 'account-deletion'
export const LEGAL_CONTACT_EMAIL = 'moneysheet.site@gmail.com'
export function publicLegalPath(page: PublicLegalPage, base = '/') {
 const prefix = base === '' ? './' : base.endsWith('/') ? base : base + '/'
 return prefix + page + '/'
}
