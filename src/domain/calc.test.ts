import { describe, expect, it } from 'vitest'
import { balance, budgetUtilization, categoryTotals, invoiceAmountInput, invoiceNeedsAttention, invoiceStatus, isOverdue, isZikui, parseCurrencyInput, profitMargin, remainingBudgetDisplay, signedInvoiceAmount, totalExpenses, totalIncome } from './calc'
import { canCreateProject, canCreateWorker } from './freeTier'
import type { Expense, Invoice, Project } from './types'

const project: Project = {
  id: 'p1',
  name: 'Site',
  clientName: 'Dana',
  budget: 1000,
  createdDate: 1,
  endDate: null,
  isActive: true,
  notes: '',
  lastModified: 1,
}

const expenses: Expense[] = [
  {
    id: 'e1',
    category: 'MATERIALS',
    amount: 250,
    descriptionText: 'Wood',
    date: 1,
    projectId: 'p1',
    workerId: null,
    unitsWorked: null,
    laborTypeSnapshot: null,
    notes: null,
    receiptImageUri: null,
    lastModified: 1,
  },
]

const invoices: Invoice[] = [
  { id: 'i1', amount: 400, dueDate: 1, isPaid: true, clientName: 'Dana', createdDate: 1, projectId: 'p1', lastModified: 1 },
  { id: 'i2', amount: 100, dueDate: 1, isPaid: false, clientName: 'Dana', createdDate: 1, projectId: 'p1', lastModified: 1 },
]

describe('project calculations', () => {
  it('counts only paid invoices as income', () => {
    expect(totalExpenses('p1', expenses)).toBe(250)
    expect(totalIncome('p1', invoices)).toBe(400)
    expect(balance('p1', expenses, invoices)).toBe(150)
    expect(profitMargin('p1', expenses, invoices)).toBe(37.5)
    expect(budgetUtilization(project, expenses)).toBe(25)
    expect(remainingBudgetDisplay(project, expenses)).toBe(750)
  })

  it('marks unpaid invoices overdue after the due date', () => {
    const due = new Date(2026, 5, 10, 9, 0, 0, 0).getTime()
    const unpaid = { ...invoices[1], dueDate: due }
    expect(isOverdue(unpaid, new Date(2026, 5, 11, 0, 0, 0, 1).getTime())).toBe(true)
    expect(isOverdue({ ...invoices[0], dueDate: due }, new Date(2026, 5, 11).getTime())).toBe(false)
  })

  it('keeps an unpaid invoice pending through the due date', () => {
    const dueToday = new Date(2026, 11, 22, 8, 0, 0, 0).getTime()
    const unpaid = { ...invoices[1], dueDate: dueToday }
    expect(isOverdue(unpaid, new Date(2026, 11, 22, 23, 59, 59, 0).getTime())).toBe(false)
    expect(isOverdue(unpaid, new Date(2026, 11, 21, 18, 0, 0, 0).getTime())).toBe(false)
    expect(isOverdue(unpaid, new Date(2026, 11, 23, 0, 0, 0, 0).getTime())).toBe(true)
  })

  it('subtracts paid zikui invoices from income, balance, and profit margin', () => {
    const withZikui: Invoice[] = [
      ...invoices,
      { id: 'z1', amount: -150, dueDate: 1, isPaid: true, clientName: 'Dana', createdDate: 1, projectId: 'p1', lastModified: 1 },
      { id: 'z2', amount: -50, dueDate: 1, isPaid: false, clientName: 'Dana', createdDate: 1, projectId: 'p1', lastModified: 1 },
    ]
    expect(totalIncome('p1', withZikui)).toBe(250)
    expect(balance('p1', expenses, withZikui)).toBe(0)
    expect(profitMargin('p1', expenses, withZikui)).toBe(0)
  })

  it('never marks a zikui invoice overdue, even when unpaid and past due', () => {
    const due = new Date(2026, 5, 10, 9, 0, 0, 0).getTime()
    const unpaidZikui: Invoice = { id: 'z1', amount: -80, dueDate: due, isPaid: false, clientName: 'Dana', createdDate: 1, projectId: 'p1', lastModified: 1 }
    const later = new Date(2026, 5, 20, 12, 0, 0, 0).getTime()
    expect(isZikui(unpaidZikui)).toBe(true)
    expect(isOverdue(unpaidZikui, later)).toBe(false)
    expect(invoiceStatus(unpaidZikui, later)).toBe('pending')
    expect(invoiceNeedsAttention(unpaidZikui, later)).toBe(false)
    expect(invoiceNeedsAttention({ ...invoices[1], dueDate: due }, later)).toBe(true)
  })

  it('stores zikui amounts as negative values while the form keeps a positive input', () => {
    expect(signedInvoiceAmount(1250.5, true)).toBe(-1250.5)
    expect(signedInvoiceAmount(1250.5, false)).toBe(1250.5)
    expect(signedInvoiceAmount(-40, true)).toBe(-40)
    expect(invoiceAmountInput(-400)).toBe('400')
    expect(invoiceAmountInput(400)).toBe('400')
    expect(parseCurrencyInput('-400')).toBeNull()
  })

  it('groups project expenses by category and drops empty categories', () => {
    expect(categoryTotals(expenses)).toEqual([
      { category: 'MATERIALS', amount: 250, color: '#007AFF' },
    ])
    expect(categoryTotals([])).toEqual([])
  })
})

describe('parseCurrencyInput', () => {
  it('parses grouped thousands and mixed decimal separators', () => {
    expect(parseCurrencyInput('1,250.50')).toBe(1250.5)
    expect(parseCurrencyInput('1,250')).toBe(1250)
    expect(parseCurrencyInput('1.250,50')).toBe(1250.5)
    expect(parseCurrencyInput('12,50')).toBe(12.5)
    expect(parseCurrencyInput('7,5')).toBe(7.5)
    expect(parseCurrencyInput('₪ 1,000')).toBe(1000)
  })

  it('rejects invalid, negative, and empty currency strings', () => {
    expect(parseCurrencyInput('')).toBeNull()
    expect(parseCurrencyInput('abc')).toBeNull()
    expect(parseCurrencyInput('-12.5')).toBeNull()
    expect(parseCurrencyInput('1,25,000')).toBeNull()
    expect(parseCurrencyInput('NaN')).toBeNull()
  })
})

describe('unrestricted access', () => {
  it('allows creating projects and workers without a count cap', () => {
    expect(canCreateProject(0)).toBe(true)
    expect(canCreateProject(1)).toBe(true)
    expect(canCreateProject(50)).toBe(true)
    expect(canCreateWorker(0)).toBe(true)
    expect(canCreateWorker(2)).toBe(true)
    expect(canCreateWorker(50)).toBe(true)
  })
})
