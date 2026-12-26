import { analyticsBudgetColor, isOverdue, totalExpenses, totalIncome } from './calc'
import { CATEGORY_COLORS } from './enums'
import type { AnalyticsPeriod, Expense, Invoice, Project } from './types'

export function periodStart(period: AnalyticsPeriod, now = Date.now()): number | null {
  const date = new Date(now)
  if (period === '7D') date.setDate(date.getDate() - 7)
  else if (period === '30D') date.setDate(date.getDate() - 30)
  else if (period === '90D') date.setDate(date.getDate() - 90)
  else if (period === '6M') date.setMonth(date.getMonth() - 6)
  else if (period === '1Y') date.setFullYear(date.getFullYear() - 1)
  else return null
  return date.getTime()
}

export function buildAnalytics(
  period: AnalyticsPeriod,
  projects: Project[],
  expenses: Expense[],
  invoices: Invoice[],
  now = Date.now(),
) {
  const start = periodStart(period, now)
  const filteredExpenses = start == null ? expenses : expenses.filter((expense) => expense.date >= start)
  const filteredInvoices = start == null ? invoices : invoices.filter((invoice) => invoice.createdDate >= start)
  const totalIncomeValue = filteredInvoices.filter((invoice) => invoice.isPaid).reduce((sum, invoice) => sum + invoice.amount, 0)
  const totalExpensesValue = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0)
  const pendingIncome = filteredInvoices.filter((invoice) => invoice.amount >= 0 && !invoice.isPaid && !isOverdue(invoice, now)).reduce((sum, invoice) => sum + invoice.amount, 0)
  const overdueAmount = filteredInvoices.filter((invoice) => isOverdue(invoice, now)).reduce((sum, invoice) => sum + invoice.amount, 0)

  const categoryTotals = (['MATERIALS', 'LABOR', 'EQUIPMENT', 'MISC'] as const)
    .map((category) => ({
      category,
      amount: filteredExpenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0),
      color: CATEGORY_COLORS[category],
    }))
    .filter((item) => item.amount !== 0)
    .sort((a, b) => b.amount - a.amount)

  const topProjects = [...projects]
    .map((project) => ({
      project,
      income: totalIncome(project.id, filteredInvoices),
      expenses: totalExpenses(project.id, filteredExpenses),
    }))
    .filter((item) => item.income !== 0 || item.expenses !== 0)
    .sort((a, b) => b.income - a.income)
    .slice(0, 5)

  const budgetRows = projects
    .filter((project) => project.budget > 0)
    .map((project) => {
      const spent = totalExpenses(project.id, expenses)
      const utilization = (spent / project.budget) * 100
      return {
        project,
        spent,
        utilization,
        color: analyticsBudgetColor(utilization),
      }
    })
    .sort((a, b) => b.utilization - a.utilization)
    .slice(0, 8)

  return {
    totalIncome: totalIncomeValue,
    totalExpenses: totalExpensesValue,
    netBalance: totalIncomeValue - totalExpensesValue,
    pendingIncome,
    overdueAmount,
    categoryTotals,
    topProjects,
    budgetRows,
    showMonthlyTrend: period !== '7D',
    monthlyTrend: period === '7D' ? [] : buildMonthlyTrend(filteredExpenses, filteredInvoices, start, now),
  }
}

function buildMonthlyTrend(expenses: Expense[], invoices: Invoice[], start: number | null, now: number) {
  const paid = invoices.filter((invoice) => invoice.isPaid)
  if (!expenses.length && !paid.length) return []
  const stamps = [...expenses.map((expense) => expense.date), ...paid.map((invoice) => invoice.createdDate), now]
  const startMonth = monthStart(start ?? Math.min(...stamps))
  const endMonth = monthStart(now)
  const points = []
  const cursor = new Date(startMonth)
  while (cursor.getTime() <= endMonth) {
    const monthStartMs = cursor.getTime()
    const next = new Date(cursor)
    next.setMonth(next.getMonth() + 1)
    const monthEndMs = next.getTime() - 1
    points.push({
      label: cursor.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      income: paid.filter((invoice) => invoice.createdDate >= monthStartMs && invoice.createdDate <= monthEndMs).reduce((sum, invoice) => sum + invoice.amount, 0),
      expenses: expenses.filter((expense) => expense.date >= monthStartMs && expense.date <= monthEndMs).reduce((sum, expense) => sum + expense.amount, 0),
    })
    cursor.setMonth(cursor.getMonth() + 1)
  }
  return points
}

function monthStart(ms: number): number {
  const date = new Date(ms)
  date.setDate(1)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}
