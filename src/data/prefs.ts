import type { CurrencyCode, LanguageCode, Preferences } from '../domain/types'

const KEY = 'kablanpro.prefs'

const defaults: Preferences = {
  languageCode: 'he',
  currencyCode: 'ILS',
  invoiceRemindersEnabled: false,
  overdueAlertsEnabled: false,
  budgetWarningsEnabled: false,
  hasSeenOnboarding: false,
}

export function loadPrefs(): Preferences {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...defaults }
    return { ...defaults, ...JSON.parse(raw) }
  } catch {
    return { ...defaults }
  }
}

export function savePrefs(prefs: Preferences): void {
  localStorage.setItem(KEY, JSON.stringify(prefs))
}

export function isLanguage(value: string): value is LanguageCode {
  return value === 'en' || value === 'he' || value === 'ru'
}

export function isCurrency(value: string): value is CurrencyCode {
  return ['USD', 'EUR', 'GBP', 'ILS', 'RUB', 'JPY', 'CAD', 'AUD'].includes(value)
}
