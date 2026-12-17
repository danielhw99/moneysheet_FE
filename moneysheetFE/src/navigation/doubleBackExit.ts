export const EXIT_CONFIRMATION_MS = 2000

export function isConfirmedExit(firstBack: number | null, now: number): boolean {
  return firstBack !== null && now >= firstBack && now - firstBack < EXIT_CONFIRMATION_MS
}
