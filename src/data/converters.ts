import { parseCategory, parseLaborType } from '../domain/enums'
import { sanitizeForeignKey } from '../domain/calc'
import type { Client, Expense, Invoice, LaborDetails, Project } from '../domain/types'

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length ? value : null
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function projectFromDoc(id: string, data: Record<string, unknown>): Project | null {
  const name = asString(data.name)
  if (!name) return null
  return {
    id: id.toLowerCase(),
    name,
    clientName: asString(data.clientName),
    budget: asNumber(data.budget),
    createdDate: asNumber(data.createdDate, Date.now()),
    endDate: asNullableNumber(data.endDate),
    isActive: asBoolean(data.isActive, true),
    notes: asString(data.notes),
    lastModified: asNumber(data.lastModified),
  }
}

export function expenseFromDoc(
  id: string,
  data: Record<string, unknown>,
  projectIds: Set<string>,
  workerIds: Set<string>,
): Expense | null {
  if (typeof data.category !== 'string' || typeof data.descriptionText !== 'string') return null
  return {
    id: id.toLowerCase(),
    category: parseCategory(data.category),
    amount: asNumber(data.amount),
    descriptionText: data.descriptionText,
    date: asNumber(data.date, Date.now()),
    projectId: sanitizeForeignKey(asNullableString(data.projectId)?.toLowerCase() ?? null, projectIds),
    workerId: sanitizeForeignKey(asNullableString(data.workerId)?.toLowerCase() ?? null, workerIds),
    unitsWorked: asNullableNumber(data.unitsWorked),
    laborTypeSnapshot: parseLaborType(asNullableString(data.laborTypeSnapshot)),
    notes: asNullableString(data.notes),
    receiptImageUri: typeof data.receiptImageUri === 'string' && data.receiptImageUri.startsWith('https://') ? data.receiptImageUri : null,
    lastModified: asNumber(data.lastModified),
  }
}

export function invoiceFromDoc(id: string, data: Record<string, unknown>, projectIds: Set<string>): Invoice | null {
  if (typeof data.clientName !== 'string') return null
  return {
    id: id.toLowerCase(),
    amount: asNumber(data.amount),
    dueDate: asNumber(data.dueDate, Date.now()),
    isPaid: asBoolean(data.isPaid, false),
    clientName: data.clientName,
    createdDate: asNumber(data.createdDate, Date.now()),
    projectId: sanitizeForeignKey(asNullableString(data.projectId)?.toLowerCase() ?? null, projectIds),
    lastModified: asNumber(data.lastModified),
  }
}

export function clientFromDoc(id: string, data: Record<string, unknown>): Client | null {
  const name = asString(data.name)
  if (!name) return null
  return {
    id: id.toLowerCase(),
    name,
    email: asNullableString(data.email),
    phone: asNullableString(data.phone),
    address: asNullableString(data.address),
    notes: asNullableString(data.notes),
    lastModified: asNumber(data.lastModified),
  }
}

export function laborFromDoc(id: string, data: Record<string, unknown>): LaborDetails | null {
  const workerName = asString(data.workerName)
  const laborType = parseLaborType(asNullableString(data.laborType))
  if (!workerName || !laborType) return null
  return {
    id: id.toLowerCase(),
    workerName,
    laborType,
    hourlyRate: asNullableNumber(data.hourlyRate),
    dailyRate: asNullableNumber(data.dailyRate),
    contractPrice: asNullableNumber(data.contractPrice),
    notes: asNullableString(data.notes),
    createdDate: asNumber(data.createdDate, Date.now()),
    lastModified: asNumber(data.lastModified),
  }
}

export function projectToDoc(project: Project): Record<string, unknown> {
  return {
    name: project.name,
    clientName: project.clientName,
    budget: project.budget,
    createdDate: project.createdDate,
    endDate: project.endDate,
    isActive: project.isActive,
    notes: project.notes ?? '',
    lastModified: Date.now(),
  }
}

export function expenseToDoc(expense: Expense): Record<string, unknown> {
  return {
    category: expense.category,
    amount: expense.amount,
    descriptionText: expense.descriptionText,
    date: expense.date,
    projectId: expense.projectId,
    workerId: expense.workerId,
    unitsWorked: expense.unitsWorked,
    laborTypeSnapshot: expense.laborTypeSnapshot,
    notes: expense.notes,
    receiptImageUri: expense.receiptImageUri?.startsWith('https://') ? expense.receiptImageUri : null,
    lastModified: Date.now(),
  }
}

export function invoiceToDoc(invoice: Invoice): Record<string, unknown> {
  return {
    amount: invoice.amount,
    dueDate: invoice.dueDate,
    isPaid: invoice.isPaid,
    clientName: invoice.clientName,
    createdDate: invoice.createdDate,
    projectId: invoice.projectId,
    lastModified: Date.now(),
  }
}

export function clientToDoc(client: Client): Record<string, unknown> {
  return {
    name: client.name,
    email: client.email,
    phone: client.phone,
    address: client.address,
    notes: client.notes,
    lastModified: Date.now(),
  }
}

export function laborToDoc(worker: LaborDetails): Record<string, unknown> {
  return {
    workerName: worker.workerName,
    laborType: worker.laborType,
    hourlyRate: worker.hourlyRate,
    dailyRate: worker.dailyRate,
    contractPrice: worker.contractPrice,
    notes: worker.notes,
    createdDate: worker.createdDate,
    lastModified: Date.now(),
  }
}
