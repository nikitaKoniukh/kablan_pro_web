import { describe, expect, it } from 'vitest'
import { extractTotalAmount, guessCategoryFromDescription, parseInvoiceLines } from './ocrParser'

describe('OCR parser', () => {
  it('prefers Hebrew total-to-pay over a later subtotal', () => {
    const amount = extractTotalAmount(['מחיר אחרי הנחה 100.00', 'סה"כ לתשלום 118.00'])
    expect(amount).toBe(118)
  })

  it('reads English amount due', () => {
    expect(extractTotalAmount(['Amount due', '42.50'])).toBe(42.5)
  })

  it('parses a date and description', () => {
    const parsed = parseInvoiceLines(['Invoice 123', 'Date: 26/02/2026', 'Total 10.00'])
    expect(parsed.amount).toBe(10)
    expect(parsed.date).not.toBeNull()
    expect(parsed.description.length).toBeGreaterThan(0)
  })

  it('guesses category from English description words', () => {
    expect(guessCategoryFromDescription('lumber supplies')).toBe('MATERIALS')
    expect(guessCategoryFromDescription('tool rental')).toBe('EQUIPMENT')
    expect(guessCategoryFromDescription('crew wages')).toBe('LABOR')
  })
})
