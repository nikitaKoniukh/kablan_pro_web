import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut, deleteUser, type User } from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import { subscribeUserData, deleteAccountData } from '../data/repo'
import { loadPrefs, savePrefs } from '../data/prefs'
import { readBrowserEnv, shouldUseGoogleRedirectSignIn } from '../lib/pwaEnv'
import i18n from '../i18n'
import type { AppData, AppTab, Preferences } from '../domain/types'
import { localeFor } from '../domain/enums'
import { formatMoney } from '../domain/calc'

const emptyData: AppData = { projects: [], expenses: [], invoices: [], clients: [], workers: [] }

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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [data, setData] = useState<AppData>(emptyData)
  const [prefs, setPrefsState] = useState<Preferences>(() => loadPrefs())
  const [tab, setTabState] = useState<AppTab>('projects')
  const [stacks, setStacks] = useState<Record<AppTab, string[]>>({
    projects: [], expenses: [], invoices: [], labor: [], clients: [], analytics: [], settings: [],
  })
  const [error, setError] = useState<string | null>(null)
  const [wide, setWide] = useState(() => window.innerWidth >= 900)

  useEffect(() => {
    void getRedirectResult(auth).catch((error: Error) => {
      setError(error.message.includes('auth/unauthorized-domain') ? 'auth/unauthorized-domain' : error.message)
    })
    return onAuthStateChanged(auth, (next) => {
      setUser(next)
      setAuthReady(true)
      if (!next) setData(emptyData)
    })
  }, [])

  useEffect(() => {
    if (!user) return
    return subscribeUserData(user.uid, setData, (err) => setError(err.message))
  }, [user])

  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= 900)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    document.documentElement.lang = prefs.languageCode
    document.documentElement.dir = prefs.languageCode === 'he' ? 'rtl' : 'ltr'
    void i18n.changeLanguage(prefs.languageCode)
    savePrefs(prefs)
  }, [prefs])

  const locale = localeFor(prefs.languageCode)
  const money = useMemo(() => (amount: number) => formatMoney(amount, prefs.currencyCode, locale), [prefs.currencyCode, locale])

  const value = useMemo<Store>(() => ({
    user,
    authReady,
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
    setPrefs: (patch) => {
      setPrefsState((current) => ({ ...current, ...patch }))
      if (patch.languageCode) {
        setStacks({ projects: [], expenses: [], invoices: [], labor: [], clients: [], analytics: [], settings: [] })
      }
    },
    setError,
    signIn: async () => {
      if (shouldUseGoogleRedirectSignIn(readBrowserEnv())) {
        await signInWithRedirect(auth, googleProvider)
        return
      }
      try {
        await signInWithPopup(auth, googleProvider)
      } catch (error) {
        const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
        if (
          code === 'auth/popup-blocked'
          || code === 'auth/cancelled-popup-request'
          || code === 'auth/operation-not-supported-in-this-environment'
        ) {
          await signInWithRedirect(auth, googleProvider)
          return
        }
        throw error
      }
    },
    signOutUser: async () => { await signOut(auth) },
    deleteAccount: async () => {
      if (!auth.currentUser) return
      await deleteAccountData(auth.currentUser.uid)
      await deleteUser(auth.currentUser)
    },
  }), [user, authReady, data, prefs, tab, stacks, error, wide, locale, money])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const value = useContext(StoreContext)
  if (!value) throw new Error('Store missing')
  return value
}
