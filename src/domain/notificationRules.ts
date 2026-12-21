import { addDays, startOfDay } from './enums'
import { budgetUtilization } from './calc'
import type { Expense, Invoice, Preferences, Project } from './types'

export interface InAppReminder {
  id: string
  kind: 'upcoming' | 'overdue' | 'budget80' | 'budget100'
  titleKey: string
  bodyKey: string
  bodyArgs: Record<string, string>
  projectId?: string
  invoiceId?: string
}

export function buildReminders(
  prefs: Preferences,
  projects: Project[],
  expenses: Expense[],
  invoices: Invoice[],
  formatMoney: (amount: number) => string,
  now = Date.now(),
): InAppReminder[] {
  const reminders: InAppReminder[] = []

  for (const invoice of invoices) {
    if (invoice.isPaid) continue
    if (prefs.invoiceRemindersEnabled) {
      const reminderAt = addDays(startOfDay(invoice.dueDate), -3)
      if (now >= reminderAt && now < invoice.dueDate) {
        reminders.push({
          id: `invoice-upcoming-${invoice.id}`,
          kind: 'upcoming',
          titleKey: 'notification.invoiceDueSoon.title',
          bodyKey: 'notification.invoiceDueSoon.body',
          bodyArgs: { a1: invoice.clientName, a2: formatMoney(invoice.amount) },
          invoiceId: invoice.id,
        })
      }
    }
    if (prefs.overdueAlertsEnabled) {
      const overdueAlertAt = addDays(invoice.dueDate, 1)
      if (now >= overdueAlertAt) {
        reminders.push({
          id: `invoice-overdue-${invoice.id}`,
          kind: 'overdue',
          titleKey: 'notification.invoiceOverdue.title',
          bodyKey: 'notification.invoiceOverdue.body',
          bodyArgs: { a1: invoice.clientName, a2: formatMoney(invoice.amount) },
          invoiceId: invoice.id,
        })
      }
    }
  }

  if (prefs.budgetWarningsEnabled) {
    for (const project of projects) {
      const utilization = budgetUtilization(project, expenses)
      if (utilization >= 100) {
        reminders.push({
          id: `budget-100-${project.id}`,
          kind: 'budget100',
          titleKey: 'notification.budgetHundred.title',
          bodyKey: 'notification.budgetHundred.body',
          bodyArgs: {
            a1: project.name,
            a2: formatMoney(expenses.filter((expense) => expense.projectId === project.id).reduce((sum, expense) => sum + expense.amount, 0)),
            a3: formatMoney(project.budget),
          },
          projectId: project.id,
        })
      } else if (utilization >= 80) {
        reminders.push({
          id: `budget-80-${project.id}`,
          kind: 'budget80',
          titleKey: 'notification.budgetEighty.title',
          bodyKey: 'notification.budgetEighty.body',
          bodyArgs: {
            a1: project.name,
            a2: formatMoney(expenses.filter((expense) => expense.projectId === project.id).reduce((sum, expense) => sum + expense.amount, 0)),
            a3: formatMoney(project.budget),
          },
          projectId: project.id,
        })
      }
    }
  }

  return reminders
}
