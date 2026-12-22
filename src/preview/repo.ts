import type { AppData, Client, Expense, Invoice, LaborDetails, Project } from '../domain/types'
import { getPreviewData, updatePreviewData } from './memory'

function upsert<T extends { id: string }>(items: T[], next: T): T[] {
  return items.some((item) => item.id === next.id) ? items.map((item) => (item.id === next.id ? next : item)) : [...items, next]
}

export function subscribeUserData(_uid: string, onChange: (data: AppData) => void): () => void {
  onChange(getPreviewData())
  return () => undefined
}

export async function saveProject(_uid: string, project: Project): Promise<void> {
  updatePreviewData((data) => ({ ...data, projects: upsert(data.projects, project) }))
}

export async function saveExpense(_uid: string, expense: Expense): Promise<void> {
  updatePreviewData((data) => ({ ...data, expenses: upsert(data.expenses, expense) }))
}

export async function saveInvoice(_uid: string, invoice: Invoice): Promise<void> {
  updatePreviewData((data) => ({ ...data, invoices: upsert(data.invoices, invoice) }))
}

export async function saveClient(_uid: string, client: Client): Promise<void> {
  updatePreviewData((data) => ({ ...data, clients: upsert(data.clients, client) }))
}

export async function saveWorker(_uid: string, worker: LaborDetails): Promise<void> {
  updatePreviewData((data) => ({ ...data, workers: upsert(data.workers, worker) }))
}

export async function deleteExpenseDoc(_uid: string, expense: Expense): Promise<void> {
  updatePreviewData((data) => ({ ...data, expenses: data.expenses.filter((item) => item.id !== expense.id) }))
}

export async function deleteInvoiceDoc(_uid: string, id: string): Promise<void> {
  updatePreviewData((data) => ({ ...data, invoices: data.invoices.filter((item) => item.id !== id) }))
}

export async function deleteClientDoc(_uid: string, id: string): Promise<void> {
  updatePreviewData((data) => ({ ...data, clients: data.clients.filter((item) => item.id !== id) }))
}

export async function deleteProjectCascade(_uid: string, projectId: string): Promise<void> {
  updatePreviewData((data) => ({
    ...data,
    projects: data.projects.filter((item) => item.id !== projectId),
    expenses: data.expenses.filter((item) => item.projectId !== projectId),
    invoices: data.invoices.filter((item) => item.projectId !== projectId),
  }))
}

export async function deleteWorkerKeepExpenses(_uid: string, workerId: string): Promise<void> {
  updatePreviewData((data) => ({
    ...data,
    workers: data.workers.filter((item) => item.id !== workerId),
    expenses: data.expenses.map((expense) => (expense.workerId === workerId ? { ...expense, workerId: null } : expense)),
  }))
}

export async function renameClientLinks(_uid: string, oldName: string, newName: string): Promise<void> {
  if (!oldName || oldName === newName) return
  updatePreviewData((data) => ({
    ...data,
    projects: data.projects.map((project) => (project.clientName === oldName ? { ...project, clientName: newName } : project)),
    invoices: data.invoices.map((invoice) => (invoice.clientName === oldName ? { ...invoice, clientName: newName } : invoice)),
  }))
}

export async function uploadReceipt(_uid: string, _expenseId: string, blob: Blob): Promise<string> {
  return URL.createObjectURL(blob)
}

export async function deleteAccountData(): Promise<void> {
  updatePreviewData(() => ({ projects: [], expenses: [], invoices: [], clients: [], workers: [] }))
}

export async function ensureClientByName(_uid: string, name: string, data: AppData, extra?: Partial<Client>): Promise<void> {
  const exists = data.clients.some((client) => client.name.toLowerCase() === name.toLowerCase())
  if (exists || !name.trim()) return
  await saveClient(_uid, {
    id: crypto.randomUUID().toLowerCase(),
    name: name.trim(),
    email: extra?.email ?? null,
    phone: extra?.phone ?? null,
    address: extra?.address ?? null,
    notes: extra?.notes ?? null,
    lastModified: Date.now(),
  })
}
