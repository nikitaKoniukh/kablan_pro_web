import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from 'firebase/auth'
import i18n from '../i18n'
import { formatMoney } from '../domain/calc'
import { localeFor } from '../domain/enums'
import type { AppData, AppTab, LanguageCode, Preferences } from '../domain/types'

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

function monthStamp(offset: number, day = 8): number {
  const date = new Date()
  date.setMonth(date.getMonth() + offset, day)
  date.setHours(10, 0, 0, 0)
  return date.getTime()
}

function previewData(language: LanguageCode): AppData {
  const he = language === 'he'
  const ru = language === 'ru'
  const names = he
    ? { p1: 'שיפוץ דירה מודרנית', c1: 'שרה לוי', p2: 'שיפוץ מרפסת יוקרתית', c2: 'יוסי ומירב כהן', p3: 'בניית משרד עכשווי', c3: 'טקפלו בע״מ' }
    : ru
      ? { p1: 'Ремонт современной квартиры', c1: 'Сара Леви', p2: 'Ремонт роскошного балкона', c2: 'Йоси и Меирав Коэн', p3: 'Современный офис', c3: 'TechFlow Ltd' }
      : { p1: 'Modern Apartment Renovation', c1: 'Sarah Levi', p2: 'Luxury Balcony Remodel', c2: 'Yossi & Meirav Cohen', p3: 'Contemporary Office Build', c3: 'TechFlow Ltd' }

  return {
    clients: [
      { id: 'c1', name: names.c1, email: 'sarah@example.com', phone: '050-1111111', address: null, notes: null, lastModified: monthStamp(-2) },
      { id: 'c2', name: names.c2, email: 'yossi@example.com', phone: '050-2222222', address: null, notes: null, lastModified: monthStamp(-2) },
      { id: 'c3', name: names.c3, email: 'office@example.com', phone: '03-3333333', address: null, notes: null, lastModified: monthStamp(-1) },
    ],
    projects: [
      { id: 'p1', name: names.p1, clientName: names.c1, budget: 120000, createdDate: monthStamp(-8), endDate: monthStamp(2), isActive: true, notes: '', lastModified: monthStamp(0) },
      { id: 'p2', name: names.p2, clientName: names.c2, budget: 150000, createdDate: monthStamp(-6), endDate: monthStamp(3), isActive: true, notes: '', lastModified: monthStamp(0) },
      { id: 'p3', name: names.p3, clientName: names.c3, budget: 250000, createdDate: monthStamp(-4), endDate: monthStamp(4), isActive: true, notes: '', lastModified: monthStamp(0) },
    ],
    workers: [
      { id: 'w1', workerName: he ? 'דוד מזרחי' : ru ? 'Давид Мизрахи' : 'David Mizrahi', laborType: 'DAILY', hourlyRate: null, dailyRate: 850, contractPrice: null, notes: null, createdDate: monthStamp(-5), lastModified: monthStamp(0) },
    ],
    expenses: [
      { id: 'e1', category: 'MATERIALS', amount: 18500, descriptionText: he ? 'ריצוף ודבק' : 'Tiles and adhesive', date: monthStamp(-5, 4), projectId: 'p1', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-5) },
      { id: 'e2', category: 'LABOR', amount: 12400, descriptionText: he ? 'עבודת צוות' : 'Crew labor', date: monthStamp(-4, 12), projectId: 'p1', workerId: 'w1', unitsWorked: 8, laborTypeSnapshot: 'DAILY', notes: null, receiptImageUri: null, lastModified: monthStamp(-4) },
      { id: 'e3', category: 'EQUIPMENT', amount: 9800, descriptionText: he ? 'השכרת פיגומים' : 'Scaffold rental', date: monthStamp(-3, 9), projectId: 'p2', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-3) },
      { id: 'e4', category: 'MATERIALS', amount: 22100, descriptionText: he ? 'זכוכית ומעקה' : 'Glass and railing', date: monthStamp(-2, 6), projectId: 'p2', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-2) },
      { id: 'e5', category: 'MATERIALS', amount: 31200, descriptionText: he ? 'מחיצות זכוכית' : 'Glass partitions', date: monthStamp(-1, 11), projectId: 'p3', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(-1) },
      { id: 'e6', category: 'MISC', amount: 4300, descriptionText: he ? 'פינוי פסולת' : 'Waste removal', date: monthStamp(0, 3), projectId: 'p1', workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: null, lastModified: monthStamp(0) },
      { id: 'e7', category: 'LABOR', amount: 7600, descriptionText: he ? 'חשמלאי' : 'Electrician', date: monthStamp(0, 7), projectId: 'p3', workerId: 'w1', unitsWorked: 6, laborTypeSnapshot: 'DAILY', notes: null, receiptImageUri: null, lastModified: monthStamp(0) },
    ],
    invoices: [
      { id: 'i1', amount: 42000, dueDate: monthStamp(-4, 20), isPaid: true, clientName: names.c1, createdDate: monthStamp(-5, 2), projectId: 'p1', lastModified: monthStamp(-4) },
      { id: 'i2', amount: 38000, dueDate: monthStamp(-2, 18), isPaid: true, clientName: names.c1, createdDate: monthStamp(-3, 5), projectId: 'p1', lastModified: monthStamp(-2) },
      { id: 'i3', amount: 51000, dueDate: monthStamp(-1, 15), isPaid: true, clientName: names.c2, createdDate: monthStamp(-2, 3), projectId: 'p2', lastModified: monthStamp(-1) },
      { id: 'i4', amount: 64000, dueDate: monthStamp(0, 22), isPaid: true, clientName: names.c3, createdDate: monthStamp(-1, 8), projectId: 'p3', lastModified: monthStamp(0) },
      { id: 'i5', amount: 28000, dueDate: monthStamp(1, 10), isPaid: false, clientName: names.c2, createdDate: monthStamp(0, 2), projectId: 'p2', lastModified: monthStamp(0) },
      { id: 'i6', amount: 19000, dueDate: monthStamp(-1, 1), isPaid: false, clientName: names.c3, createdDate: monthStamp(-2, 14), projectId: 'p3', lastModified: monthStamp(-1) },
    ],
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const language = languageFromQuery()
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
  const data = useMemo(() => previewData(prefs.languageCode), [prefs.languageCode])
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

  useEffect(() => {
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
