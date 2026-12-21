import { categoryLabelKey, laborTypeLabelKey } from './enums'
import { balance, totalExpenses, totalIncome } from './calc'
import type { AppData, Preferences } from './types'

export function buildJsonExport(data: AppData, prefs: Preferences, now = new Date()): string {
  const snapshot = {
    exportedAt: now.toISOString(),
    preferences: {
      languageCode: prefs.languageCode,
      currencyCode: prefs.currencyCode,
      invoiceRemindersEnabled: prefs.invoiceRemindersEnabled,
      overdueAlertsEnabled: prefs.overdueAlertsEnabled,
      budgetWarningsEnabled: prefs.budgetWarningsEnabled,
    },
    projects: data.projects.map((project) => ({
      id: project.id.toUpperCase(),
      name: project.name,
      clientName: project.clientName,
      budget: project.budget,
      createdDate: new Date(project.createdDate).toISOString(),
      endDate: project.endDate == null ? null : new Date(project.endDate).toISOString(),
      isActive: project.isActive,
      totalExpenses: totalExpenses(project.id, data.expenses),
      totalIncome: totalIncome(project.id, data.invoices),
      balance: balance(project.id, data.expenses, data.invoices),
    })),
    expenses: data.expenses.map((expense) => {
      const project = data.projects.find((item) => item.id === expense.projectId)
      const worker = data.workers.find((item) => item.id === expense.workerId)
      return {
        id: expense.id.toUpperCase(),
        category: categoryLabelKey(expense.category),
        amount: expense.amount,
        description: expense.descriptionText,
        date: new Date(expense.date).toISOString(),
        unitsWorked: expense.unitsWorked,
        laborTypeSnapshot: expense.laborTypeSnapshot ? laborTypeLabelKey(expense.laborTypeSnapshot) : null,
        notes: expense.notes,
        projectID: expense.projectId ? expense.projectId.toUpperCase() : null,
        projectName: project?.name ?? null,
        workerID: expense.workerId ? expense.workerId.toUpperCase() : null,
        workerName: worker?.workerName ?? null,
        hasReceiptImage: Boolean(expense.receiptImageUri),
      }
    }),
    invoices: data.invoices.map((invoice) => {
      const project = data.projects.find((item) => item.id === invoice.projectId)
      return {
        id: invoice.id.toUpperCase(),
        amount: invoice.amount,
        dueDate: new Date(invoice.dueDate).toISOString(),
        isPaid: invoice.isPaid,
        clientName: invoice.clientName,
        createdDate: new Date(invoice.createdDate).toISOString(),
        isOverdue: !invoice.isPaid && invoice.dueDate < Date.now(),
        projectID: invoice.projectId ? invoice.projectId.toUpperCase() : null,
        projectName: project?.name ?? null,
      }
    }),
    clients: data.clients.map((client) => ({
      id: client.id.toUpperCase(),
      name: client.name,
      email: client.email,
      phone: client.phone,
      address: client.address,
      notes: client.notes,
    })),
    workers: data.workers.map((worker) => ({
      id: worker.id.toUpperCase(),
      workerName: worker.workerName,
      laborType: laborTypeLabelKey(worker.laborType),
      rate: worker.contractPrice,
      hourlyRate: worker.hourlyRate,
      dailyRate: worker.dailyRate,
      notes: worker.notes,
      createdDate: new Date(worker.createdDate).toISOString(),
    })),
  }
  return JSON.stringify(snapshot, null, 2)
}

export function exportFileName(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `contractor-cashflow-${year}-${month}-${day}.json`
}
