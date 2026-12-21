import { describe, expect, it } from 'vitest'
import { expenseFromDoc, laborFromDoc, projectFromDoc, projectToDoc } from './converters'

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
})
