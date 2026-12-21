import { describe, expect, it } from 'vitest'
import { balance, budgetUtilization, categoryTotals, isOverdue, profitMargin, remainingBudgetDisplay, totalExpenses, totalIncome } from './calc'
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
    expect(isOverdue(invoices[1], 2)).toBe(true)
    expect(isOverdue(invoices[0], 2)).toBe(false)
  })

  it('groups project expenses by category and drops empty categories', () => {
    expect(categoryTotals(expenses)).toEqual([
      { category: 'MATERIALS', amount: 250, color: '#007AFF' },
    ])
    expect(categoryTotals([])).toEqual([])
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
