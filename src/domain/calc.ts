import { CATEGORY_COLORS, EXPENSE_CATEGORIES, startOfDay } from './enums'
import type { Expense, ExpenseCategory, Invoice, LaborDetails, Project } from './types'

export function projectExpenses(projectId: string, expenses: Expense[]): Expense[] {
  return expenses.filter((expense) => expense.projectId === projectId)
}

export function projectInvoices(projectId: string, invoices: Invoice[]): Invoice[] {
  return invoices.filter((invoice) => invoice.projectId === projectId)
}

export function totalExpenses(projectId: string, expenses: Expense[]): number {
  return projectExpenses(projectId, expenses).reduce((sum, expense) => sum + expense.amount, 0)
}

export function totalIncome(projectId: string, invoices: Invoice[]): number {
  return projectInvoices(projectId, invoices)
    .filter((invoice) => invoice.isPaid)
    .reduce((sum, invoice) => sum + invoice.amount, 0)
}

export function balance(projectId: string, expenses: Expense[], invoices: Invoice[]): number {
  return totalIncome(projectId, invoices) - totalExpenses(projectId, expenses)
}

export function profitMargin(projectId: string, expenses: Expense[], invoices: Invoice[]): number {
  const income = totalIncome(projectId, invoices)
  if (income <= 0) return 0
  return ((income - totalExpenses(projectId, expenses)) / income) * 100
}

export function budgetUtilization(project: Project, expenses: Expense[]): number {
  if (project.budget <= 0) return 0
  return (totalExpenses(project.id, expenses) / project.budget) * 100
}

export function remainingBudgetDisplay(project: Project, expenses: Expense[]): number {
  return Math.max(0, project.budget - totalExpenses(project.id, expenses))
}

export function remainingBudgetRaw(project: Project, expenses: Expense[]): number {
  return project.budget - totalExpenses(project.id, expenses)
}

export function budgetBarColor(utilization: number): string {
  if (utilization < 50) return '#34C759'
  if (utilization < 80) return '#FF9500'
  return '#FF3B30'
}

export function analyticsBudgetColor(utilization: number): string {
  if (utilization >= 100) return '#FF3B30'
  if (utilization >= 80) return '#FF9500'
  return '#007AFF'
}

export function isZikui(invoice: Pick<Invoice, 'amount'> | number): boolean {
  const amount = typeof invoice === 'number' ? invoice : invoice.amount
  return amount < 0
}

export function signedInvoiceAmount(positiveAmount: number, zikui: boolean): number {
  const absolute = Math.abs(positiveAmount)
  return zikui ? -absolute : absolute
}

export function invoiceAmountInput(amount: number): string {
  return String(Math.abs(amount))
}

export function isExpenseRefund(expense: Pick<Expense, 'amount'> | number): boolean {
  const amount = typeof expense === 'number' ? expense : expense.amount
  return amount < 0
}

export function signedExpenseAmount(positiveAmount: number, refund: boolean): number {
  const absolute = Math.abs(positiveAmount)
  return refund ? -absolute : absolute
}

export function expenseAmountInput(amount: number): string {
  return String(Math.abs(amount))
}

export function positiveDecimalInput(raw: string): string {
  return raw.replace(/[-−]/g, '')
}

export function progressShare(part: number, total: number): number {
  if (!total) return 0
  return (part / total) * 100
}

export function displayUtilization(utilization: number): number {
  return Math.max(0, utilization)
}

export function invoiceNeedsAttention(invoice: Invoice, now = Date.now()): boolean {
  if (isZikui(invoice) || invoice.isPaid) return false
  const status = invoiceStatus(invoice, now)
  return status === 'overdue' || status === 'pending'
}

export function isOverdue(invoice: Invoice, now = Date.now()): boolean {
  return !isZikui(invoice) && !invoice.isPaid && startOfDay(invoice.dueDate) < startOfDay(now)
}

export function invoiceStatus(invoice: Invoice, now = Date.now()): 'paid' | 'overdue' | 'pending' {
  if (invoice.isPaid) return 'paid'
  if (isOverdue(invoice, now)) return 'overdue'
  return 'pending'
}

export function workerExpenses(workerId: string, expenses: Expense[]): Expense[] {
  return expenses.filter((expense) => expense.workerId === workerId)
}

export function workerTotalEarned(workerId: string, expenses: Expense[]): number {
  return workerExpenses(workerId, expenses).reduce((sum, expense) => sum + expense.amount, 0)
}

export function workerBillableExpenses(workerId: string, expenses: Expense[]): Expense[] {
  return workerExpenses(workerId, expenses).filter((expense) => !isExpenseRefund(expense))
}

export function workerTotalUnits(workerId: string, expenses: Expense[]): number {
  return workerBillableExpenses(workerId, expenses).reduce((sum, expense) => sum + (expense.unitsWorked ?? 0), 0)
}

export function workerDaysWorked(workerId: string, expenses: Expense[]): number {
  const days = new Set(
    workerBillableExpenses(workerId, expenses).map((expense) => {
      const date = new Date(expense.date)
      return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    }),
  )
  return days.size
}

export function effectiveRate(worker: LaborDetails, type: LaborDetails['laborType']): number | null {
  if (type === 'HOURLY') return worker.hourlyRate ?? (worker.laborType === 'HOURLY' ? worker.contractPrice : null)
  if (type === 'DAILY') return worker.dailyRate ?? (worker.laborType === 'DAILY' ? worker.contractPrice : null)
  return worker.contractPrice
}

export function supportsHourly(worker: LaborDetails): boolean {
  return worker.hourlyRate != null || worker.laborType === 'HOURLY'
}

export function supportsDaily(worker: LaborDetails): boolean {
  return worker.dailyRate != null || worker.laborType === 'DAILY'
}

export function formatMoney(amount: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}

export function parseCurrencyInput(raw: string): number | null {
  const stripped = raw.replace(/[\s\u00A0\u202F]/g, '')
  if (!stripped) return null
  const value = stripped.replace(/[^\d,.\-]/g, '')
  if (!value || value.includes('-')) return null

  let normalized = value
  const lastComma = value.lastIndexOf(',')
  const lastDot = value.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    if (lastComma > lastDot) {
      normalized = value.replace(/\./g, '').replace(',', '.')
      if (normalized.includes(',')) return null
    } else {
      normalized = value.replace(/,/g, '')
    }
  } else if (lastComma >= 0) {
    if (/^\d{1,3}(,\d{3})+$/.test(value)) normalized = value.replace(/,/g, '')
    else if (/^\d+,\d+$/.test(value) || /^,\d+$/.test(value)) normalized = value.replace(',', '.')
    else return null
  }

  if (!/^\d+(\.\d+)?$/.test(normalized) && !/^\.\d+$/.test(normalized)) return null
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed) || parsed < 0) return null
  return parsed
}

export function sanitizeForeignKey(id: string | null | undefined, existing: Set<string>): string | null {
  if (!id) return null
  return existing.has(id) ? id : null
}

export function categoryTotals(expenses: Expense[]): Array<{ category: ExpenseCategory; amount: number; color: string }> {
  return EXPENSE_CATEGORIES
    .map((category) => ({
      category,
      amount: expenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0),
      color: CATEGORY_COLORS[category],
    }))
    .filter((item) => item.amount !== 0)
    .sort((a, b) => b.amount - a.amount)
}
