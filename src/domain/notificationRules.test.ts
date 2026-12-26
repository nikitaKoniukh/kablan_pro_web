import { describe, expect, it } from 'vitest'
import { buildReminders } from './notificationRules'
import type { Expense, Invoice, Preferences, Project } from './types'

const prefs: Preferences = {
  languageCode: 'en',
  currencyCode: 'ILS',
  invoiceRemindersEnabled: true,
  overdueAlertsEnabled: true,
  budgetWarningsEnabled: false,
  hasSeenOnboarding: true,
}

const dueSoon = new Date(2026, 11, 28, 12, 0, 0, 0).getTime()
const overdueDue = new Date(2026, 11, 10, 12, 0, 0, 0).getTime()
const now = new Date(2026, 11, 26, 12, 0, 0, 0).getTime()

function invoice(partial: Partial<Invoice> & Pick<Invoice, 'id' | 'amount' | 'dueDate'>): Invoice {
  return {
    isPaid: false,
    clientName: 'Dana',
    createdDate: now,
    projectId: 'p1',
    lastModified: now,
    ...partial,
  }
}

describe('invoice reminders', () => {
  it('creates upcoming and overdue reminders for unpaid invoices', () => {
    const reminders = buildReminders(
      prefs,
      [],
      [],
      [
        invoice({ id: 'soon', amount: 100, dueDate: dueSoon }),
        invoice({ id: 'late', amount: 80, dueDate: overdueDue }),
      ],
      (amount) => String(amount),
      now,
    )
    expect(reminders.map((item) => item.id)).toEqual(['invoice-upcoming-soon', 'invoice-overdue-late'])
  })

  it('skips upcoming and overdue reminders for zikui invoices', () => {
    const reminders = buildReminders(
      prefs,
      [],
      [],
      [
        invoice({ id: 'zikui-soon', amount: -100, dueDate: dueSoon }),
        invoice({ id: 'zikui-late', amount: -80, dueDate: overdueDue }),
      ],
      (amount) => String(amount),
      now,
    )
    expect(reminders).toEqual([])
  })
})

describe('budget reminders', () => {
  const project: Project = {
    id: 'p1',
    name: 'Site',
    clientName: 'Dana',
    budget: 1000,
    createdDate: now,
    endDate: null,
    isActive: true,
    notes: '',
    lastModified: now,
  }
  const budgetPrefs: Preferences = { ...prefs, budgetWarningsEnabled: true, invoiceRemindersEnabled: false, overdueAlertsEnabled: false }

  function expense(id: string, amount: number): Expense {
    return {
      id,
      category: 'MATERIALS',
      amount,
      descriptionText: 'Wood',
      date: now,
      projectId: 'p1',
      workerId: null,
      unitsWorked: null,
      laborTypeSnapshot: null,
      notes: null,
      receiptImageUri: null,
      lastModified: now,
    }
  }

  it('drops a budget warning after an expense refund brings spend back under 80%', () => {
    const over = buildReminders(budgetPrefs, [project], [expense('e1', 850)], [], (amount) => String(amount), now)
    expect(over.map((item) => item.kind)).toEqual(['budget80'])
    const afterRefund = buildReminders(budgetPrefs, [project], [expense('e1', 850), expense('e2', -100)], [], (amount) => String(amount), now)
    expect(afterRefund).toEqual([])
  })
})
