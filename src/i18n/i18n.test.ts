import { describe, expect, it } from 'vitest'
import en from './en.json'
import he from './he.json'
import ru from './ru.json'

describe('refund and credit-note wording', () => {
  it('uses Credit note for invoices and Refund for expenses in English', () => {
    expect(en['invoice.kind.zikui']).toBe('Credit note')
    expect(en['invoice.zikui']).toBe('Credit note')
    expect(en['expense.kind.refund']).toBe('Refund')
    expect(en['expense.refund']).toBe('Refund')
    expect(en['expense.kind.expense']).toBe('Expense')
  })

  it('keeps זיכוי for invoices and expenses in Hebrew', () => {
    expect(he['invoice.kind.zikui']).toBe('זיכוי')
    expect(he['invoice.zikui']).toBe('זיכוי')
    expect(he['expense.kind.refund']).toBe('זיכוי')
    expect(he['expense.refund']).toBe('זיכוי')
    expect(he['expense.kind.expense']).toBe('הוצאה')
  })

  it('uses Возврат instead of Зикуй in Russian for invoices and expenses', () => {
    const russian = JSON.stringify(ru)
    expect(russian).not.toMatch(/[Зз]икуй/)
    expect(ru['invoice.kind.zikui']).toBe('Возврат')
    expect(ru['invoice.zikui']).toBe('Возврат')
    expect(ru['invoice.newZikuiTitle']).toBe('Новый возврат')
    expect(ru['invoice.editZikuiTitle']).toBe('Редактировать возврат')
    expect(ru['expense.kind.refund']).toBe('Возврат')
    expect(ru['expense.refund']).toBe('Возврат')
    expect(ru['expense.kind.expense']).toBe('Расход')
  })
})
