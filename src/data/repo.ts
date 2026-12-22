import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, listAll, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from '../firebase'
import type { AppData, Client, Expense, Invoice, LaborDetails, Project } from '../domain/types'
import {
  clientFromDoc,
  clientToDoc,
  expenseFromDoc,
  expenseToDoc,
  invoiceFromDoc,
  invoiceToDoc,
  laborFromDoc,
  laborToDoc,
  projectFromDoc,
  projectToDoc,
} from './converters'

function userCol(uid: string, name: string) {
  return collection(db, 'users', uid, name)
}

function userDoc(uid: string, name: string, id: string) {
  return doc(db, 'users', uid, name, id)
}

export function subscribeUserData(uid: string, onChange: (data: AppData) => void, onError: (error: Error) => void): () => void {
  let projects: Project[] = []
  let expensesRaw: Array<{ id: string; data: Record<string, unknown> }> = []
  let invoicesRaw: Array<{ id: string; data: Record<string, unknown> }> = []
  let clients: Client[] = []
  let workers: LaborDetails[] = []

  const emit = () => {
    const projectIds = new Set(projects.map((project) => project.id))
    const workerIds = new Set(workers.map((worker) => worker.id))
    const expenses = expensesRaw
      .map((item) => expenseFromDoc(item.id, item.data, projectIds, workerIds))
      .filter((item): item is Expense => item != null)
    const invoices = invoicesRaw
      .map((item) => invoiceFromDoc(item.id, item.data, projectIds))
      .filter((item): item is Invoice => item != null)
    onChange({ projects, expenses, invoices, clients, workers })
  }

  const unsubscribers = [
    onSnapshot(userCol(uid, 'projects'), (snap) => {
      projects = snap.docs.map((item) => projectFromDoc(item.id, item.data() as Record<string, unknown>)).filter((item): item is Project => item != null)
      emit()
    }, (error) => onError(error)),
    onSnapshot(userCol(uid, 'expenses'), (snap) => {
      expensesRaw = snap.docs.map((item) => ({ id: item.id, data: item.data() as Record<string, unknown> }))
      emit()
    }, (error) => onError(error)),
    onSnapshot(userCol(uid, 'invoices'), (snap) => {
      invoicesRaw = snap.docs.map((item) => ({ id: item.id, data: item.data() as Record<string, unknown> }))
      emit()
    }, (error) => onError(error)),
    onSnapshot(userCol(uid, 'clients'), (snap) => {
      clients = snap.docs.map((item) => clientFromDoc(item.id, item.data() as Record<string, unknown>)).filter((item): item is Client => item != null)
      emit()
    }, (error) => onError(error)),
    onSnapshot(userCol(uid, 'laborDetails'), (snap) => {
      workers = snap.docs.map((item) => laborFromDoc(item.id, item.data() as Record<string, unknown>)).filter((item): item is LaborDetails => item != null)
      emit()
    }, (error) => onError(error)),
  ]

  return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
}

export async function saveProject(uid: string, project: Project): Promise<void> {
  await setDoc(userDoc(uid, 'projects', project.id), projectToDoc(project), { merge: true })
}

export async function saveExpense(uid: string, expense: Expense): Promise<void> {
  await setDoc(userDoc(uid, 'expenses', expense.id), expenseToDoc(expense), { merge: true })
}

export async function saveInvoice(uid: string, invoice: Invoice): Promise<void> {
  await setDoc(userDoc(uid, 'invoices', invoice.id), invoiceToDoc(invoice), { merge: true })
}

export async function saveClient(uid: string, client: Client): Promise<void> {
  await setDoc(userDoc(uid, 'clients', client.id), clientToDoc(client), { merge: true })
}

export async function saveWorker(uid: string, worker: LaborDetails): Promise<void> {
  await setDoc(userDoc(uid, 'laborDetails', worker.id), laborToDoc(worker), { merge: true })
}

export async function deleteExpenseDoc(uid: string, expense: Expense): Promise<void> {
  await deleteDoc(userDoc(uid, 'expenses', expense.id))
  await deleteReceipt(uid, expense.id)
}

export async function deleteInvoiceDoc(uid: string, id: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'invoices', id))
}

export async function deleteClientDoc(uid: string, id: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'clients', id))
}

export async function deleteProjectCascade(uid: string, projectId: string, data: AppData): Promise<void> {
  const expenses = data.expenses.filter((expense) => expense.projectId === projectId)
  const invoices = data.invoices.filter((invoice) => invoice.projectId === projectId)
  const refs = [
    ...expenses.map((expense) => userDoc(uid, 'expenses', expense.id)),
    ...invoices.map((invoice) => userDoc(uid, 'invoices', invoice.id)),
    userDoc(uid, 'projects', projectId),
  ]
  for (let index = 0; index < refs.length; index += 400) {
    const batch = writeBatch(db)
    refs.slice(index, index + 400).forEach((item) => batch.delete(item))
    await batch.commit()
  }
  await Promise.all(expenses.map((expense) => deleteReceipt(uid, expense.id)))
}

export async function deleteWorkerKeepExpenses(uid: string, workerId: string, data: AppData): Promise<void> {
  const linked = data.expenses.filter((expense) => expense.workerId === workerId)
  const batch = writeBatch(db)
  for (const expense of linked) {
    batch.set(userDoc(uid, 'expenses', expense.id), expenseToDoc({ ...expense, workerId: null }), { merge: true })
  }
  batch.delete(userDoc(uid, 'laborDetails', workerId))
  await batch.commit()
}

export async function renameClientLinks(uid: string, oldName: string, newName: string, data: AppData): Promise<void> {
  if (!oldName || oldName === newName) return
  const batch = writeBatch(db)
  for (const project of data.projects.filter((item) => item.clientName === oldName)) {
    batch.set(userDoc(uid, 'projects', project.id), projectToDoc({ ...project, clientName: newName }), { merge: true })
  }
  for (const invoice of data.invoices.filter((item) => item.clientName === oldName)) {
    batch.set(userDoc(uid, 'invoices', invoice.id), invoiceToDoc({ ...invoice, clientName: newName }), { merge: true })
  }
  await batch.commit()
}

export async function uploadReceipt(uid: string, expenseId: string, blob: Blob, extension = 'jpg'): Promise<string> {
  const objectRef = ref(storage, `users/${uid}/receipts/${expenseId}.${extension}`)
  await uploadBytes(objectRef, blob, { contentType: blob.type || 'image/jpeg' })
  return getDownloadURL(objectRef)
}

export async function deleteReceipt(uid: string, expenseId: string): Promise<void> {
  const extensions = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf']
  await Promise.all(
    extensions.map((extension) => deleteObject(ref(storage, `users/${uid}/receipts/${expenseId}.${extension}`)).catch(() => undefined)),
  )
  try {
    const listed = await listAll(ref(storage, `users/${uid}/receipts`))
    await Promise.all(
      listed.items
        .filter((item) => item.name === expenseId || item.name.startsWith(`${expenseId}.`))
        .map((item) => deleteObject(item).catch(() => undefined)),
    )
  } catch {
    // Listing can fail when Storage rules only allow object reads.
  }
}

async function deleteCollection(uid: string, name: string): Promise<Array<Record<string, unknown> & { id: string }>> {
  const snap = await getDocs(userCol(uid, name))
  for (let index = 0; index < snap.docs.length; index += 400) {
    const batch = writeBatch(db)
    snap.docs.slice(index, index + 400).forEach((item) => batch.delete(item.ref))
    await batch.commit()
  }
  return snap.docs.map((item) => ({ id: item.id, ...(item.data() as Record<string, unknown>) }))
}

export async function deleteAccountData(uid: string): Promise<void> {
  const expenses = await deleteCollection(uid, 'expenses')
  await Promise.all(expenses.map((expense) => deleteReceipt(uid, expense.id)))
  for (const name of ['projects', 'invoices', 'clients', 'laborDetails']) {
    await deleteCollection(uid, name)
  }
  try {
    const listed = await listAll(ref(storage, `users/${uid}/receipts`))
    await Promise.all(listed.items.map((item) => deleteObject(item)))
  } catch {
    // Storage may already be empty, or listing may be blocked by rules.
  }
  await deleteDoc(doc(db, 'users', uid)).catch(() => undefined)
}

export async function ensureClientByName(uid: string, name: string, data: AppData, extra?: Partial<Client>): Promise<void> {
  const exists = data.clients.some((client) => client.name.toLowerCase() === name.toLowerCase())
  if (exists || !name.trim()) return
  await saveClient(uid, {
    id: crypto.randomUUID().toLowerCase(),
    name: name.trim(),
    email: extra?.email ?? null,
    phone: extra?.phone ?? null,
    address: extra?.address ?? null,
    notes: extra?.notes ?? null,
    lastModified: Date.now(),
  })
}
