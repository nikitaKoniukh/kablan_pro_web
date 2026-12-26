import { describe, expect, it } from 'vitest'
import { buildAnalytics } from './analytics'
import type { Expense, Invoice, Project } from './types'

const now = new Date(2026, 11, 22, 12, 0, 0, 0).getTime()

function monthsAgo(months: number, day = 15): number {
  return new Date(2026, 11 - months, day, 10, 0, 0, 0).getTime()
}

const projects: Project[] = [
  { id: 'recent', name: 'Recent', clientName: 'Dana', budget: 1000, createdDate: monthsAgo(2), endDate: null, isActive: true, notes: '', lastModified: now },
  { id: 'old', name: 'Old', clientName: 'Dana', budget: 1000, createdDate: monthsAgo(10), endDate: null, isActive: true, notes: '', lastModified: now },
]

const expenses: Expense[] = [
  { id: 'e-recent', category: 'MATERIALS', amount: 200, descriptionText: 'Recent wood', date: monthsAgo(2), projectId: 'recent', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: now },
  { id: 'e-old', category: 'LABOR', amount: 800, descriptionText: 'Old crew', date: monthsAgo(8), projectId: 'old', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: now },
]

const invoices: Invoice[] = [
  { id: 'i-recent', amount: 500, dueDate: monthsAgo(1), isPaid: true, clientName: 'Dana', createdDate: monthsAgo(2), projectId: 'recent', lastModified: now },
  { id: 'i-old', amount: 1500, dueDate: monthsAgo(7), isPaid: true, clientName: 'Dana', createdDate: monthsAgo(8), projectId: 'old', lastModified: now },
  { id: 'i-pending', amount: 90, dueDate: now, isPaid: false, clientName: 'Dana', createdDate: monthsAgo(1), projectId: 'recent', lastModified: now },
  { id: 'i-overdue', amount: 40, dueDate: monthsAgo(8), isPaid: false, clientName: 'Dana', createdDate: monthsAgo(8), projectId: 'old', lastModified: now },
]

describe('analytics periods', () => {
  it('filters 6M KPIs, categories, and monthlyTrend separately from 1Y', () => {
    const six = buildAnalytics('6M', projects, expenses, invoices, now)
    const year = buildAnalytics('1Y', projects, expenses, invoices, now)

    expect(six.totalIncome).toBe(500)
    expect(year.totalIncome).toBe(2000)
    expect(six.totalExpenses).toBe(200)
    expect(year.totalExpenses).toBe(1000)
    expect(six.netBalance).toBe(300)
    expect(year.netBalance).toBe(1000)
    expect(six.pendingIncome).toBe(90)
    expect(year.pendingIncome).toBe(90)
    expect(six.overdueAmount).toBe(0)
    expect(year.overdueAmount).toBe(40)
    expect(six.categoryTotals).toEqual([{ category: 'MATERIALS', amount: 200, color: '#007AFF' }])
    expect(year.categoryTotals.map((item) => item.amount).sort((a, b) => b - a)).toEqual([800, 200])
    expect(six.monthlyTrend.length).toBeLessThan(year.monthlyTrend.length)
    expect(six.monthlyTrend.length).toBeLessThanOrEqual(7)
  })

  it('computes topProjects from the selected period', () => {
    const six = buildAnalytics('6M', projects, expenses, invoices, now)
    const year = buildAnalytics('1Y', projects, expenses, invoices, now)
    const all = buildAnalytics('All', projects, expenses, invoices, now)

    expect(six.topProjects.map((item) => item.project.id)).toEqual(['recent'])
    expect(six.topProjects[0].income).toBe(500)
    expect(year.topProjects.map((item) => item.project.id)).toEqual(['old', 'recent'])
    expect(year.topProjects[0].income).toBe(1500)
    expect(all.topProjects).toHaveLength(2)
  })

  it('lets paid zikui reduce income and ignores unpaid zikui in overdue and pending totals', () => {
    const withZikui: Invoice[] = [
      ...invoices,
      { id: 'i-zikui-paid', amount: -200, dueDate: monthsAgo(1), isPaid: true, clientName: 'Dana', createdDate: monthsAgo(2), projectId: 'recent', lastModified: now },
      { id: 'i-zikui-unpaid', amount: -75, dueDate: monthsAgo(8), isPaid: false, clientName: 'Dana', createdDate: monthsAgo(2), projectId: 'recent', lastModified: now },
    ]
    const six = buildAnalytics('6M', projects, expenses, withZikui, now)
    expect(six.totalIncome).toBe(300)
    expect(six.netBalance).toBe(100)
    expect(six.pendingIncome).toBe(90)
    expect(six.overdueAmount).toBe(0)
    expect(six.topProjects.find((item) => item.project.id === 'recent')?.income).toBe(300)
    const recentMonth = six.monthlyTrend.find((point) => point.income === 300)
    expect(recentMonth).toBeTruthy()
  })

  it('lets expense refunds reduce totals, category spend, and monthly expenses', () => {
    const withRefunds: Expense[] = [
      ...expenses,
      { id: 'e-refund', category: 'MATERIALS', amount: -50, descriptionText: 'Returned wood', date: monthsAgo(2), projectId: 'recent', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: now },
      { id: 'e-labor-refund', category: 'LABOR', amount: -20, descriptionText: 'Crew refund', date: monthsAgo(2), projectId: 'recent', workerId: 'w1', unitsWorked: 1, laborTypeSnapshot: 'DAILY', notes: null, receiptImageUri: null, lastModified: now },
    ]
    const six = buildAnalytics('6M', projects, withRefunds, invoices, now)
    expect(six.totalExpenses).toBe(130)
    expect(six.netBalance).toBe(370)
    expect(six.categoryTotals).toEqual([
      { category: 'MATERIALS', amount: 150, color: '#007AFF' },
      { category: 'LABOR', amount: -20, color: '#FF9500' },
    ])
    expect(six.topProjects.find((item) => item.project.id === 'recent')?.expenses).toBe(130)
    expect(six.monthlyTrend.some((point) => point.expenses === 130)).toBe(true)
    const recentBudget = six.budgetRows.find((item) => item.project.id === 'recent')
    expect(recentBudget?.spent).toBe(130)
    expect(recentBudget?.utilization).toBe(13)
  })

  it('keeps a project with only expense refunds in topProjects and can produce a negative expense month', () => {
    const refundOnly: Expense[] = [
      { id: 'e-refund-only', category: 'MATERIALS', amount: -90, descriptionText: 'Returned tiles', date: monthsAgo(2), projectId: 'recent', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: now },
    ]
    const six = buildAnalytics('6M', projects, refundOnly, [], now)
    expect(six.totalExpenses).toBe(-90)
    expect(six.categoryTotals).toEqual([{ category: 'MATERIALS', amount: -90, color: '#007AFF' }])
    expect(six.topProjects.map((item) => item.project.id)).toEqual(['recent'])
    expect(six.topProjects[0].expenses).toBe(-90)
    expect(six.monthlyTrend.some((point) => point.expenses < 0)).toBe(true)
    expect(six.budgetRows.find((item) => item.project.id === 'recent')?.utilization).toBe(-9)
  })

  it('keeps a project with only paid zikui in topProjects and can produce a negative month', () => {
    const zikuiOnly: Invoice[] = [
      { id: 'i-zikui-only', amount: -500, dueDate: monthsAgo(1), isPaid: true, clientName: 'Dana', createdDate: monthsAgo(2), projectId: 'recent', lastModified: now },
    ]
    const six = buildAnalytics('6M', projects, [], zikuiOnly, now)
    expect(six.totalIncome).toBe(-500)
    expect(six.topProjects.map((item) => item.project.id)).toEqual(['recent'])
    expect(six.topProjects[0].income).toBe(-500)
    expect(six.monthlyTrend.some((point) => point.income < 0)).toBe(true)
  })
})
