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

const TABS: { id: AppTab; key: string; icon: string }[] = [
  { id: 'projects', key: 'tab.projects', icon: '📁' },
  { id: 'expenses', key: 'tab.expenses', icon: '💲' },
  { id: 'invoices', key: 'tab.invoices', icon: '📄' },
  { id: 'labor', key: 'tab.labor', icon: '👷' },
  { id: 'clients', key: 'tab.clients', icon: '👥' },
  { id: 'analytics', key: 'tab.analytics', icon: '📊' },
  { id: 'settings', key: 'tab.settings', icon: '⚙️' },
]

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

  const nav = (
    <>
      {TABS.map((tab) => (
        <button key={tab.id} className={store.tab === tab.id ? 'active' : ''} onClick={() => store.tab === tab.id ? store.popToRoot() : store.setTab(tab.id)}>
          <span>{tab.icon}</span>
          {t(tab.key)}
        </button>
      ))}
    </>
  )

  return (
    <div className={store.wide ? 'layout-wide' : 'app-shell'}>
      {store.wide ? <nav className="sidenav">{nav}</nav> : null}
      <div className="app-shell" style={{ flex: 1 }}>{screen}</div>
      {!store.wide ? <nav className="tabbar">{nav}</nav> : null}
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
