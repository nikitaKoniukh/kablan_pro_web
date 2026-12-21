import type { CurrencyCode, ExpenseCategory, LaborType, LanguageCode } from './types'

export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['MATERIALS', 'LABOR', 'EQUIPMENT', 'MISC']
export const LABOR_TYPES: LaborType[] = ['HOURLY', 'DAILY', 'SUBCONTRACTOR']
export const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'he', label: 'עברית' },
  { code: 'ru', label: 'Русский' },
]
export const CURRENCIES: { code: CurrencyCode; labelKey: string }[] = [
  { code: 'USD', labelKey: '$ USD' },
  { code: 'EUR', labelKey: '€ EUR' },
  { code: 'GBP', labelKey: '£ GBP' },
  { code: 'ILS', labelKey: '₪ ILS' },
  { code: 'RUB', labelKey: '₽ RUB' },
  { code: 'JPY', labelKey: '¥ JPY' },
  { code: 'CAD', labelKey: 'C$ CAD' },
  { code: 'AUD', labelKey: 'A$ AUD' },
]

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  MATERIALS: '#007AFF',
  LABOR: '#FF9500',
  EQUIPMENT: '#8E8E93',
  MISC: '#AF52DE',
}

export function parseCategory(value: string | null | undefined): ExpenseCategory {
  const upper = (value ?? '').toUpperCase()
  if (upper === 'MATERIALS' || upper === 'MATERIAL') return 'MATERIALS'
  if (upper === 'LABOR') return 'LABOR'
  if (upper === 'EQUIPMENT') return 'EQUIPMENT'
  if (upper === 'MISC' || upper === 'MISCELLANEOUS') return 'MISC'
  if (value === 'Materials') return 'MATERIALS'
  if (value === 'Labor') return 'LABOR'
  if (value === 'Equipment') return 'EQUIPMENT'
  if (value === 'Miscellaneous') return 'MISC'
  return 'MISC'
}

export function parseLaborType(value: string | null | undefined): LaborType | null {
  if (!value) return null
  const upper = value.toUpperCase()
  if (upper === 'CONTRACT' || upper === 'SUBCONTRACTOR') return 'SUBCONTRACTOR'
  if (upper === 'HOURLY' || value === 'Hourly') return 'HOURLY'
  if (upper === 'DAILY' || value === 'Daily') return 'DAILY'
  return null
}

export function categoryLabelKey(category: ExpenseCategory): string {
  switch (category) {
    case 'MATERIALS':
      return 'Materials'
    case 'LABOR':
      return 'Labor'
    case 'EQUIPMENT':
      return 'Equipment'
    case 'MISC':
      return 'Miscellaneous'
  }
}

export function laborTypeLabelKey(type: LaborType): string {
  switch (type) {
    case 'HOURLY':
      return 'Hourly'
    case 'DAILY':
      return 'Daily'
    case 'SUBCONTRACTOR':
      return 'Subcontractor'
  }
}

export function usesQuantity(type: LaborType): boolean {
  return type === 'HOURLY' || type === 'DAILY'
}

export function localeFor(language: LanguageCode): string {
  if (language === 'he') return 'he-IL'
  if (language === 'ru') return 'ru-RU'
  return 'en-US'
}

export function newId(): string {
  return crypto.randomUUID().toLowerCase()
}

export function startOfDay(ms: number): number {
  const date = new Date(ms)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

export function endOfDay(ms: number): number {
  const date = new Date(ms)
  date.setHours(23, 59, 59, 999)
  return date.getTime()
}

export function addDays(ms: number, days: number): number {
  const date = new Date(ms)
  date.setDate(date.getDate() + days)
  return date.getTime()
}

export function toDateInput(ms: number): string {
  const date = new Date(ms)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function fromDateInput(value: string): number {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, (month ?? 1) - 1, day ?? 1).getTime()
}
