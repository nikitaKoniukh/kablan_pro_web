import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from 'firebase/auth'
import i18n from '../i18n'
import { formatMoney } from '../domain/calc'
import { localeFor } from '../domain/enums'
import type { AppData, AppTab, LanguageCode, Preferences } from '../domain/types'
import { getPreviewData, setPreviewLanguage, subscribePreviewData } from './memory'

interface Store {
  user: User | null
  authReady: boolean
  data: AppData
  prefs: Preferences
  tab: AppTab
  stack: string[]
  error: string | null
  wide: boolean
  locale: string
  money: (amount: number) => string
  setTab: (tab: AppTab) => void
  openRoute: (tab: AppTab, route: string) => void
  push: (route: string) => void
  pop: () => void
  popToRoot: () => void
  setPrefs: (patch: Partial<Preferences>) => void
  setError: (message: string | null) => void
  signIn: () => Promise<void>
  signOutUser: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const StoreContext = createContext<Store | null>(null)

function languageFromQuery(): LanguageCode {
  const lang = new URLSearchParams(window.location.search).get('lang')
  if (lang === 'en' || lang === 'ru' || lang === 'he') return lang
  return 'he'
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const language = languageFromQuery()
  setPreviewLanguage(language)
  const [tab, setTabState] = useState<AppTab>('projects')
  const [stacks, setStacks] = useState<Record<AppTab, string[]>>({
    projects: [], expenses: [], invoices: [], labor: [], clients: [], analytics: [], settings: [],
  })
  const [prefs, setPrefsState] = useState<Preferences>({
    languageCode: language,
    currencyCode: 'ILS',
    invoiceRemindersEnabled: true,
    overdueAlertsEnabled: true,
    budgetWarningsEnabled: true,
    hasSeenOnboarding: true,
  })
  const [wide, setWide] = useState(() => window.innerWidth >= 900)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState(getPreviewData)
  const user = useMemo(() => ({
    uid: 'preview-user',
    displayName: prefs.languageCode === 'he' ? 'דוד בן-עמי' : prefs.languageCode === 'ru' ? 'Давид Бен-Ами' : 'David Ben-Ami',
    email: 'david@kablanpro.example',
  }) as User, [prefs.languageCode])

  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= 900)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => subscribePreviewData(() => setData(getPreviewData())), [])

  useEffect(() => {
    setPreviewLanguage(prefs.languageCode)
    document.documentElement.lang = prefs.languageCode
    document.documentElement.dir = prefs.languageCode === 'he' ? 'rtl' : 'ltr'
    void i18n.changeLanguage(prefs.languageCode)
  }, [prefs.languageCode])

  const locale = localeFor(prefs.languageCode)
  const money = useMemo(() => (amount: number) => formatMoney(amount, prefs.currencyCode, locale), [prefs.currencyCode, locale])

  const value = useMemo<Store>(() => ({
    user,
    authReady: true,
    data,
    prefs,
    tab,
    stack: stacks[tab],
    error,
    wide,
    locale,
    money,
    setTab: (next) => {
      setStacks((current) => ({ ...current, [tab]: [] }))
      setTabState(next)
    },
    openRoute: (nextTab, route) => {
      setStacks((current) => ({ ...current, [tab]: [], [nextTab]: [route] }))
      setTabState(nextTab)
    },
    push: (route) => setStacks((current) => ({ ...current, [tab]: [...current[tab], route] })),
    pop: () => setStacks((current) => ({ ...current, [tab]: current[tab].slice(0, -1) })),
    popToRoot: () => setStacks((current) => ({ ...current, [tab]: [] })),
    setPrefs: (patch) => setPrefsState((current) => ({ ...current, ...patch })),
    setError,
    signIn: async () => undefined,
    signOutUser: async () => undefined,
    deleteAccount: async () => undefined,
  }), [user, data, prefs, tab, stacks, error, wide, locale, money])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const value = useContext(StoreContext)
  if (!value) throw new Error('Store missing')
  return value
}
