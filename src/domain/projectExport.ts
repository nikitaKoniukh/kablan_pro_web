import { categoryLabelKey } from './enums'
import { balance, budgetUtilization, isExpenseRefund, isOverdue, isZikui, profitMargin, projectExpenses, projectInvoices, totalExpenses, totalIncome } from './calc'
import type { Expense, Invoice, Project } from './types'

export function generateProjectExportText(options: {
  project: Project
  expenses: Expense[]
  invoices: Invoice[]
  includeExpenses: boolean
  includeInvoices: boolean
  formatMoney: (amount: number) => string
  formatDate: (ms: number) => string
  formatDateTime: (ms: number) => string
  now?: number
}): string {
  const { project, includeExpenses, includeInvoices, formatMoney, formatDate, formatDateTime } = options
  const expenses = projectExpenses(project.id, options.expenses)
  const invoices = projectInvoices(project.id, options.invoices)
  const spent = totalExpenses(project.id, options.expenses)
  const income = totalIncome(project.id, options.invoices)
  let text = `PROJECT: ${project.name}
Client: ${project.clientName}
Status: ${project.isActive ? 'Active' : 'Inactive'}
Created: ${formatDate(project.createdDate)}

FINANCIAL SUMMARY
Budget: ${formatMoney(project.budget)}
Total Expenses: ${formatMoney(spent)}
Total Income: ${formatMoney(income)}
Net Balance: ${formatMoney(balance(project.id, options.expenses, options.invoices))}
Profit Margin: ${profitMargin(project.id, options.expenses, options.invoices).toFixed(1)}%
Budget Utilization: ${budgetUtilization(project, options.expenses).toFixed(1)}%`

  if (includeExpenses && expenses.length) {
    text += `\n\nEXPENSES (${expenses.length})`
    text += `\n${'-'.repeat(50)}`
    for (const expense of [...expenses].sort((a, b) => b.date - a.date)) {
      const kind = isExpenseRefund(expense) ? ' REFUND' : ''
      text += `\n${formatDate(expense.date)} - ${categoryLabelKey(expense.category)}${kind}
  ${expense.descriptionText}
  ${formatMoney(expense.amount)}`
    }
  }

  if (includeInvoices && invoices.length) {
    text += `\n\nINVOICES (${invoices.length})`
    text += `\n${'-'.repeat(50)}`
    for (const invoice of [...invoices].sort((a, b) => b.createdDate - a.createdDate)) {
      const now = options.now ?? Date.now()
      const status = invoice.isPaid ? 'PAID' : isOverdue(invoice, now) ? 'OVERDUE' : 'PENDING'
      const kind = isZikui(invoice) ? ' ZIKUI' : ''
      text += `\n${formatDate(invoice.createdDate)} - ${status}${kind}
  Due: ${formatDate(invoice.dueDate)}
  ${formatMoney(invoice.amount)}`
    }
  }

  text += `\n\n${'='.repeat(50)}`
  text += `\nExported: ${formatDateTime(options.now ?? Date.now())}`
  return text
}
