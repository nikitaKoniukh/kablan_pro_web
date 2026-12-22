export type ExpenseCategory = 'MATERIALS' | 'LABOR' | 'EQUIPMENT' | 'MISC'
export type LaborType = 'HOURLY' | 'DAILY' | 'SUBCONTRACTOR'
export type LanguageCode = 'en' | 'he' | 'ru'
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'ILS' | 'RUB' | 'JPY' | 'CAD' | 'AUD'
export type InvoiceFilter = 'all' | 'paid' | 'unpaid' | 'overdue'
export type AnalyticsPeriod = '7D' | '30D' | '90D' | '6M' | '1Y' | 'All'
export type AppTab = 'projects' | 'expenses' | 'invoices' | 'labor' | 'clients' | 'analytics' | 'settings'

export interface Project {
  id: string
  name: string
  clientName: string
  budget: number
  createdDate: number
  endDate: number | null
  isActive: boolean
  notes: string
  lastModified: number
}

export interface Expense {
  id: string
  category: ExpenseCategory
  amount: number
  descriptionText: string
  date: number
  projectId: string | null
  workerId: string | null
  unitsWorked: number | null
  laborTypeSnapshot: LaborType | null
  notes: string | null
  receiptImageUri: string | null
  lastModified: number
}

export interface Invoice {
  id: string
  amount: number
  dueDate: number
  isPaid: boolean
  clientName: string
  createdDate: number
  projectId: string | null
  lastModified: number
}

export interface Client {
  id: string
  name: string
  email: string | null
  phone: string | null
  address: string | null
  notes: string | null
  lastModified: number
}

export interface LaborDetails {
  id: string
  workerName: string
  laborType: LaborType
  hourlyRate: number | null
  dailyRate: number | null
  contractPrice: number | null
  notes: string | null
  createdDate: number
  lastModified: number
}

export interface AppData {
  projects: Project[]
  expenses: Expense[]
  invoices: Invoice[]
  clients: Client[]
  workers: LaborDetails[]
}

export interface Preferences {
  languageCode: LanguageCode
  currencyCode: CurrencyCode
  invoiceRemindersEnabled: boolean
  overdueAlertsEnabled: boolean
  budgetWarningsEnabled: boolean
  hasSeenOnboarding: boolean
}
