import { describe, expect, it } from 'vitest'
import { presentMoney } from './primitives'

describe('presentMoney', () => {
  it('keeps a leading minus on shekel amounts for zikui invoices', () => {
    expect(presentMoney('-1,250.00 ₪')).toBe('-1,250.00 ₪')
    expect(presentMoney('₪-1,250.00')).toBe('-1,250.00 ₪')
    expect(presentMoney('\u200e-1,250.00 ₪')).toBe('-1,250.00 ₪')
  })
})
