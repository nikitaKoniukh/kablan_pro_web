import { describe, expect, it } from 'vitest'
import { balance, budgetUtilization, categoryTotals, displayUtilization, expenseAmountInput, invoiceAmountInput, invoiceNeedsAttention, invoiceStatus, isExpenseRefund, isOverdue, isZikui, parseCurrencyInput, positiveDecimalInput, profitMargin, remainingBudgetDisplay, signedExpenseAmount, signedInvoiceAmount, totalExpenses, totalIncome, workerDaysWorked, workerTotalEarned, workerTotalUnits } from './calc'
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

  it('lets materials and labor refunds reduce expenses, raise balance, and restore remaining budget', () => {
    const withRefunds: Expense[] = [
      ...expenses,
      {
        id: 'e-refund-materials',
        category: 'MATERIALS',
        amount: -50,
        descriptionText: 'Returned wood',
        date: 1,
        projectId: 'p1',
        workerId: null,
        unitsWorked: null,
        laborTypeSnapshot: null,
        notes: null,
        receiptImageUri: null,
        lastModified: 1,
      },
      {
        id: 'e-labor',
        category: 'LABOR',
        amount: 200,
        descriptionText: 'Crew',
        date: 1,
        projectId: 'p1',
        workerId: 'w1',
        unitsWorked: 2,
        laborTypeSnapshot: 'DAILY',
        notes: null,
        receiptImageUri: null,
        lastModified: 1,
      },
      {
        id: 'e-refund-labor',
        category: 'LABOR',
        amount: -80,
        descriptionText: 'Crew',
        date: 2,
        projectId: 'p1',
        workerId: 'w1',
        unitsWorked: 1,
        laborTypeSnapshot: 'DAILY',
        notes: null,
        receiptImageUri: null,
        lastModified: 1,
      },
    ]
    expect(totalExpenses('p1', withRefunds)).toBe(320)
    expect(balance('p1', withRefunds, invoices)).toBe(80)
    expect(budgetUtilization(project, withRefunds)).toBe(32)
    expect(remainingBudgetDisplay(project, withRefunds)).toBe(680)
    expect(workerTotalEarned('w1', withRefunds)).toBe(120)
    expect(workerTotalUnits('w1', withRefunds)).toBe(2)
    expect(workerDaysWorked('w1', withRefunds)).toBe(1)
    expect(categoryTotals(withRefunds)).toEqual([
      { category: 'MATERIALS', amount: 200, color: '#007AFF' },
      { category: 'LABOR', amount: 120, color: '#FF9500' },
    ])
  })

  it('keeps a refund-only category visible and clamps negative budget utilization for display', () => {
    const refundOnly: Expense[] = [{
      id: 'e-refund-only',
      category: 'EQUIPMENT',
      amount: -40,
      descriptionText: 'Returned tool',
      date: 1,
      projectId: 'p1',
      workerId: null,
      unitsWorked: null,
      laborTypeSnapshot: null,
      notes: null,
      receiptImageUri: null,
      lastModified: 1,
    }]
    expect(totalExpenses('p1', refundOnly)).toBe(-40)
    expect(categoryTotals(refundOnly)).toEqual([{ category: 'EQUIPMENT', amount: -40, color: '#8E8E93' }])
    expect(budgetUtilization(project, refundOnly)).toBe(-4)
    expect(displayUtilization(budgetUtilization(project, refundOnly))).toBe(0)
    expect(remainingBudgetDisplay(project, refundOnly)).toBe(1040)
  })

  it('stores expense refunds as negative amounts while the form keeps a positive input', () => {
    expect(isExpenseRefund(-25)).toBe(true)
    expect(isExpenseRefund(25)).toBe(false)
    expect(signedExpenseAmount(1250.5, true)).toBe(-1250.5)
    expect(signedExpenseAmount(1250.5, false)).toBe(1250.5)
    expect(signedExpenseAmount(-40, true)).toBe(-40)
    expect(expenseAmountInput(-400)).toBe('400')
    expect(expenseAmountInput(400)).toBe('400')
    expect(positiveDecimalInput('-12.5')).toBe('12.5')
    expect(parseCurrencyInput('-400')).toBeNull()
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
