import { useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from './state/store'
import { AuthScreen } from './screens/Auth'
import { Onboarding } from './screens/Onboarding'
import { ProjectsScreen } from './screens/Projects'
import { ExpensesScreen } from './screens/Expenses'
import { InvoicesScreen } from './screens/Invoices'
import { LaborScreen } from './screens/Labor'
import { ClientsScreen } from './screens/Clients'
import { AnalyticsScreen } from './screens/Analytics'
import { SettingsScreen } from './screens/Settings'
import { DeleteAccountPage, PrivacyPage, SupportPage, TermsPage } from './screens/Legal'
import type { AppTab } from './domain/types'
import {
  AnalyticsIcon,
  ClientsIcon,
  ExpensesIcon,
  FolderIcon,
  InvoiceIcon,
  LaborIcon,
  MoreIcon,
  SettingsIcon,
} from './ui/icons'

const TABS: { id: AppTab; key: string }[] = [
  { id: 'projects', key: 'tab.projects' },
  { id: 'expenses', key: 'tab.expenses' },
  { id: 'invoices', key: 'tab.invoices' },
  { id: 'labor', key: 'tab.labor' },
  { id: 'clients', key: 'tab.clients' },
  { id: 'analytics', key: 'tab.analytics' },
  { id: 'settings', key: 'tab.settings' },
]

const PRIMARY_TABS: AppTab[] = ['projects', 'expenses', 'invoices', 'labor']
const MORE_TABS: AppTab[] = ['clients', 'analytics', 'settings']

function TabIcon({ id }: { id: AppTab }) {
  if (id === 'projects') return <FolderIcon />
  if (id === 'expenses') return <ExpensesIcon />
  if (id === 'invoices') return <InvoiceIcon />
  if (id === 'labor') return <LaborIcon />
  if (id === 'clients') return <ClientsIcon />
  if (id === 'analytics') return <AnalyticsIcon />
  return <SettingsIcon />
}

export default function App() {
  return (
    <Routes>
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/support" element={<SupportPage />} />
      <Route path="/delete-account" element={<DeleteAccountPage />} />
      <Route path="/*" element={<AppShell />} />
    </Routes>
  )
}

function AppShell() {
  const store = useStore()
  const { t } = useTranslation()
  const [moreOpen, setMoreOpen] = useState(false)
  if (!store.authReady) return <div className="auth">{t('web.loading')}</div>
  if (!store.user) {
    return (
      <>
        <AuthScreen />
        {store.error ? (
          <div className="sheet-backdrop" onClick={() => store.setError(null)}>
            <div className="sheet" onClick={(event) => event.stopPropagation()}>
              <p>{store.error.includes('auth/unauthorized-domain') ? t('web.authUnauthorizedDomain') : store.error}</p>
              <button className="primary-btn" onClick={() => store.setError(null)}>{t('general.ok')}</button>
            </div>
          </div>
        ) : null}
      </>
    )
  }
  if (!store.prefs.hasSeenOnboarding) return <Onboarding />

  const screen = {
    projects: <ProjectsScreen />,
    expenses: <ExpensesScreen />,
    invoices: <InvoicesScreen />,
    labor: <LaborScreen />,
    clients: <ClientsScreen />,
    analytics: <AnalyticsScreen />,
    settings: <SettingsScreen />,
  }[store.tab]

  const openTab = (id: AppTab) => {
    setMoreOpen(false)
    if (store.tab === id) store.popToRoot()
    else store.setTab(id)
  }

  const sideNav = (
    <nav className="sidenav">
      <div className="brand">
        <div>
          <strong>KablanPro</strong>
          <div className="muted">{t('web.brandTag')}</div>
        </div>
        <span className="brand-mark"><FolderIcon /></span>
      </div>
      {TABS.map((tab) => (
        <button key={tab.id} type="button" className={store.tab === tab.id ? 'active' : ''} onClick={() => openTab(tab.id)}>
          <TabIcon id={tab.id} />
          {t(tab.key)}
        </button>
      ))}
    </nav>
  )

  const mobileNav = (
    <>
      <nav className="tabbar">
        {PRIMARY_TABS.map((id) => {
          const tab = TABS.find((item) => item.id === id)!
          return (
            <button key={id} type="button" className={store.tab === id ? 'active' : ''} onClick={() => openTab(id)}>
              <TabIcon id={id} />
              {t(tab.key)}
            </button>
          )
        })}
        <button type="button" className={MORE_TABS.includes(store.tab) || moreOpen ? 'active' : ''} onClick={() => setMoreOpen((open) => !open)}>
          <MoreIcon />
          {t('web.more')}
        </button>
      </nav>
      {moreOpen ? (
        <>
          <div className="more-backdrop" onClick={() => setMoreOpen(false)} />
          <div className="more-menu">
            {MORE_TABS.map((id) => {
              const tab = TABS.find((item) => item.id === id)!
              return (
                <button key={id} type="button" className={store.tab === id ? 'active' : ''} onClick={() => openTab(id)}>
                  <TabIcon id={id} />
                  {t(tab.key)}
                </button>
              )
            })}
          </div>
        </>
      ) : null}
    </>
  )

  return (
    <div className={store.wide ? 'layout-wide' : 'app-shell'}>
      {store.wide ? sideNav : null}
      <div className="workspace">{screen}</div>
      {!store.wide ? mobileNav : null}
      {store.error ? (
        <div className="sheet-backdrop" onClick={() => store.setError(null)}>
          <div className="sheet" onClick={(event) => event.stopPropagation()}>
            <p>{store.error}</p>
            <button className="primary-btn" onClick={() => store.setError(null)}>{t('general.ok')}</button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
