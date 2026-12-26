import { describe, expect, it } from 'vitest'
import { expenseFromDoc, expenseToDoc, invoiceFromDoc, invoiceToDoc, laborFromDoc, projectFromDoc, projectToDoc } from './converters'

describe('Firestore converters', () => {
  it('reads Android uppercase enums and writes notes plus lastModified', () => {
    const project = projectFromDoc('ABC', { name: 'Site', clientName: 'Dana', budget: 10, createdDate: 5, isActive: true, notes: 'keep', lastModified: 9 })
    expect(project?.id).toBe('abc')
    expect(project?.notes).toBe('keep')
    const written = projectToDoc(project!)
    expect(written.notes).toBe('keep')
    expect(typeof written.lastModified).toBe('number')

    const expense = expenseFromDoc('E1', { category: 'MATERIALS', descriptionText: 'Wood', amount: 3, date: 1 }, new Set(), new Set())
    expect(expense?.category).toBe('MATERIALS')

    const worker = laborFromDoc('W1', { workerName: 'Avi', laborType: 'CONTRACT', contractPrice: 50, createdDate: 1, lastModified: 1 })
    expect(worker?.laborType).toBe('SUBCONTRACTOR')
  })

  it('keeps a negative invoice amount as the zikui source of truth', () => {
    const invoice = invoiceFromDoc('I1', { amount: -250, dueDate: 2, isPaid: true, clientName: 'Dana', createdDate: 1, projectId: 'p1', lastModified: 3 }, new Set(['p1']))
    expect(invoice?.amount).toBe(-250)
    expect(invoiceToDoc(invoice!).amount).toBe(-250)
  })

  it('keeps a negative expense amount as the refund source of truth', () => {
    const expense = expenseFromDoc('E2', { category: 'MATERIALS', descriptionText: 'Returned wood', amount: -75, date: 1 }, new Set(), new Set())
    expect(expense?.amount).toBe(-75)
    expect(expenseToDoc(expense!).amount).toBe(-75)
  })
})
