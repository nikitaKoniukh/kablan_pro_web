import { describe, expect, it } from 'vitest'
import { buildJsonExport, exportFileName } from './exportJson'
import { generateProjectExportText } from './projectExport'
import type { AppData, Preferences } from './types'

const prefs: Preferences = {
  languageCode: 'he',
  currencyCode: 'ILS',
  invoiceRemindersEnabled: false,
  overdueAlertsEnabled: false,
  budgetWarningsEnabled: false,
  hasSeenOnboarding: true,
}

const data: AppData = {
  projects: [{ id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: 'Site', clientName: 'Dana', budget: 100, createdDate: 0, endDate: null, isActive: true, notes: '', lastModified: 1 }],
  expenses: [],
  invoices: [],
  clients: [],
  workers: [],
}

describe('export', () => {
  it('uses the iOS JSON file name and computed project totals', () => {
    expect(exportFileName(new Date('2026-12-21T10:00:00Z'))).toBe('contractor-cashflow-2026-12-21.json')
    const json = JSON.parse(buildJsonExport(data, prefs, new Date('2026-12-21T10:00:00Z')))
    expect(json.projects[0].totalExpenses).toBe(0)
    expect(json.projects[0].id).toBe('AAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA')
    expect(json.preferences.currencyCode).toBe('ILS')
  })

  it('marks invoice overdue from the passed now parameter', () => {
    const now = new Date('2020-01-15T12:00:00')
    const withInvoices: AppData = {
      ...data,
      invoices: [
        { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', amount: 50, dueDate: new Date('2020-01-20T00:00:00').getTime(), isPaid: false, clientName: 'Dana', createdDate: now.getTime(), projectId: data.projects[0].id, lastModified: 1 },
        { id: 'cccccccc-cccc-cccc-cccc-cccccccccccc', amount: 75, dueDate: new Date('2020-01-10T00:00:00').getTime(), isPaid: false, clientName: 'Dana', createdDate: now.getTime(), projectId: data.projects[0].id, lastModified: 1 },
      ],
    }
    const json = JSON.parse(buildJsonExport(withInvoices, prefs, now))
    expect(json.invoices[0].isOverdue).toBe(false)
    expect(json.invoices[1].isOverdue).toBe(true)
  })

  it('never marks a past-due zikui invoice overdue in JSON or project text export', () => {
    const now = new Date('2020-01-15T12:00:00')
    const zikui: AppData = {
      ...data,
      invoices: [
        { id: 'dddddddd-dddd-dddd-dddd-dddddddddddd', amount: -60, dueDate: new Date('2020-01-10T00:00:00').getTime(), isPaid: false, clientName: 'Dana', createdDate: now.getTime(), projectId: data.projects[0].id, lastModified: 1 },
      ],
    }
    const json = JSON.parse(buildJsonExport(zikui, prefs, now))
    expect(json.invoices[0].amount).toBe(-60)
    expect(json.invoices[0].isOverdue).toBe(false)

    const text = generateProjectExportText({
      project: data.projects[0],
      expenses: [],
      invoices: zikui.invoices,
      includeExpenses: false,
      includeInvoices: true,
      formatMoney: (amount) => `₪${amount}`,
      formatDate: () => '15 Jan 2020',
      formatDateTime: () => '15 January 2020 at 12:00',
      now: now.getTime(),
    })
    expect(text).toContain('PENDING ZIKUI')
    expect(text).not.toContain('OVERDUE')
    expect(text).toContain('₪-60')
  })

  it('exports negative expense refunds in JSON totals and project text', () => {
    const withRefunds: AppData = {
      ...data,
      expenses: [
        { id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', category: 'MATERIALS', amount: 80, descriptionText: 'Wood', date: 1, projectId: data.projects[0].id, workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: 1 },
        { id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', category: 'MATERIALS', amount: -30, descriptionText: 'Returned wood', date: 2, projectId: data.projects[0].id, workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: 1 },
      ],
    }
    const json = JSON.parse(buildJsonExport(withRefunds, prefs, new Date('2026-12-21T10:00:00Z')))
    expect(json.projects[0].totalExpenses).toBe(50)
    expect(json.projects[0].balance).toBe(-50)
    expect(json.expenses.map((item: { amount: number }) => item.amount)).toEqual([80, -30])

    const text = generateProjectExportText({
      project: data.projects[0],
      expenses: withRefunds.expenses,
      invoices: [],
      includeExpenses: true,
      includeInvoices: false,
      formatMoney: (amount) => `₪${amount}`,
      formatDate: () => '21 Dec 2026',
      formatDateTime: () => '21 December 2026 at 12:00',
      now: 0,
    })
    expect(text).toContain('Total Expenses: ₪50')
    expect(text).toContain('Materials REFUND')
    expect(text).toContain('₪-30')
  })

  it('builds the iOS project text report', () => {
    const text = generateProjectExportText({
      project: data.projects[0],
      expenses: [],
      invoices: [],
      includeExpenses: true,
      includeInvoices: true,
      formatMoney: (amount) => `₪${amount}`,
      formatDate: () => '21 Dec 2026',
      formatDateTime: () => '21 December 2026 at 12:00',
      now: 0,
    })
    expect(text).toContain('PROJECT: Site')
    expect(text).toContain('FINANCIAL SUMMARY')
  })
})
