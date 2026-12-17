import { describe, expect, it } from 'vitest'
import { EXIT_CONFIRMATION_MS, isConfirmedExit } from './doubleBackExit'

describe('two Back presses to exit', () => {
  it('requires a first press even when the clock starts at zero', () => {
    expect(isConfirmedExit(null, 0)).toBe(false)
    expect(isConfirmedExit(0, 1)).toBe(true)
  })
  it('accepts a second press only within two seconds', () => {
    expect(isConfirmedExit(1000, 2999)).toBe(true)
    expect(isConfirmedExit(1000, 1000 + EXIT_CONFIRMATION_MS)).toBe(false)
    expect(isConfirmedExit(1000, 4000)).toBe(false)
  })
  it('does not confirm when the clock moves backwards', () => {
    expect(isConfirmedExit(1000, 999)).toBe(false)
  })
})
