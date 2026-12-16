export type SavedAccount = {id:string; nickname:string; email:string}
const key = 'moneysheet:google-accounts:v1'

export function readAccounts(): SavedAccount[] {
  try {
    const values: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(values)) return []
    return values.filter(item => item && typeof item.id === 'string' && item.id.length>0 && item.id.length<=128 && typeof item.nickname === 'string' && Array.from(item.nickname).length<=50
      && typeof item.email === 'string' && item.email.length <= 254 && /^[^@\s]+@[^@\s]+$/.test(item.email)).slice(0,5)
  } catch { return [] }
}

function write(accounts: SavedAccount[]) {
  try {
    if (accounts.length) localStorage.setItem(key, JSON.stringify(accounts))
    else localStorage.removeItem(key)
    return true
  } catch { return false }
}

export function saveAccount({id,nickname,email}: SavedAccount) {
  return write([{id,nickname,email}, ...readAccounts().filter(item => item.id !== id && item.email !== email)].slice(0,5))
}

export function forgetAccount(id:string) {
  return write(readAccounts().filter(item => item.id !== id))
}
