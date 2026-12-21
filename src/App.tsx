import {
  BarChart3,
  Bell,
  Briefcase,
  FileText,
  FolderKanban,
  LayoutDashboard,
  MoreHorizontal,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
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
import { Button } from './ui/primitives'
import { Initials } from './ui/visuals'
import { cn } from './lib/cn'

const TABS: { id: AppTab; key: string }[] = [
  { id: 'projects', key: 'dashboard.title' },
  { id: 'analytics', key: 'tab.analytics' },
  { id: 'invoices', key: 'tab.invoices' },
  { id: 'expenses', key: 'tab.expenses' },
  { id: 'labor', key: 'tab.labor' },
  { id: 'clients', key: 'tab.clients' },
  { id: 'settings', key: 'tab.settings' },
]

const PRIMARY_TABS: AppTab[] = ['projects', 'analytics', 'expenses', 'invoices']
const MORE_TABS: AppTab[] = ['labor', 'clients', 'settings']

function TabIcon({ id, className }: { id: AppTab; className?: string }) {
  const props = { className: cn('h-[18px] w-[18px]', className) }
  if (id === 'projects') return <LayoutDashboard {...props} />
  if (id === 'expenses') return <Wallet {...props} />
  if (id === 'invoices') return <FileText {...props} />
  if (id === 'labor') return <Briefcase {...props} />
  if (id === 'clients') return <Users {...props} />
  if (id === 'analytics') return <BarChart3 {...props} />
  return <Settings {...props} />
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
  if (!store.authReady) {
    return <div className="grid min-h-dvh place-items-center text-muted">{t('web.loading')}</div>
  }
  if (!store.user) {
    return (
      <>
        <AuthScreen />
        {store.error ? (
          <ConfirmLikeError message={store.error.includes('auth/unauthorized-domain') ? t('web.authUnauthorizedDomain') : store.error} onClose={() => store.setError(null)} />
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
    <nav className="sticky top-0 flex h-dvh w-[232px] shrink-0 flex-col overflow-y-auto border-e border-line bg-white px-3 py-5">
      <div className="mb-5 flex items-center gap-2 px-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white">
          <FolderKanban className="h-4 w-4" />
        </span>
        <strong className="text-base">KablanPro</strong>
      </div>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={cn(
            'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-sm text-ink',
            store.tab === tab.id ? 'bg-brand font-semibold text-white' : 'hover:bg-canvas',
          )}
          onClick={() => openTab(tab.id)}
        >
          <TabIcon id={tab.id} className={store.tab === tab.id ? 'text-white' : 'text-muted'} />
          {t(tab.key)}
        </button>
      ))}
      <div className="mt-auto flex items-center gap-2 rounded-xl px-2 py-3">
        <Initials name={store.user.displayName || store.user.email || 'KP'} className="h-9 w-9" />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{store.user.displayName || store.user.email}</div>
          <div className="truncate text-xs text-muted">{t('web.account')}</div>
        </div>
      </div>
    </nav>
  )

  const mobileNav = (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white/95 px-1 pb-[calc(8px+env(safe-area-inset-bottom))] pt-2">
        {PRIMARY_TABS.map((id) => {
          const tab = TABS.find((item) => item.id === id)!
          return (
            <button key={id} type="button" className={cn('flex w-full min-w-0 flex-col items-center gap-1 overflow-hidden px-0.5 py-1 text-[10px] leading-tight text-muted', store.tab === id && 'font-semibold text-brand')} onClick={() => openTab(id)}>
              <TabIcon id={id} className="h-[22px] w-[22px]" />
              <span className="w-full text-center">{t(tab.key)}</span>
            </button>
          )
        })}
        <button type="button" className={cn('flex w-full min-w-0 flex-col items-center gap-1 overflow-hidden px-0.5 py-1 text-[10px] leading-tight text-muted', (MORE_TABS.includes(store.tab) || moreOpen) && 'font-semibold text-brand')} onClick={() => setMoreOpen((open) => !open)}>
          <MoreHorizontal className="h-[22px] w-[22px]" />
          <span className="w-full text-center">{t('web.more')}</span>
        </button>
      </nav>
      {moreOpen ? (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setMoreOpen(false)} />
          <div className="fixed inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom))] z-30 rounded-2xl border border-line bg-white p-2 shadow-xl">
            {MORE_TABS.map((id) => {
              const tab = TABS.find((item) => item.id === id)!
              return (
                <button key={id} type="button" className={cn('flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-start text-sm', store.tab === id && 'bg-brand-soft font-semibold text-brand')} onClick={() => openTab(id)}>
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
    <div className={cn('min-h-dvh bg-canvas', store.wide && 'flex')}>
      {store.wide ? sideNav : null}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        {store.wide ? (
          <div className="flex items-center justify-end gap-2 px-7 pt-5">
            <Button variant="icon" type="button" aria-label={t('web.reminders')} onClick={() => openTab('settings')}>
              <Bell className="h-4 w-4" />
            </Button>
            <div className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-muted">
              {new Intl.DateTimeFormat(store.locale, { month: 'long', year: 'numeric' }).format(Date.now())}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between px-5 pt-4">
            <strong>{t(TABS.find((tab) => tab.id === store.tab)?.key ?? 'dashboard.title')}</strong>
            <Button variant="icon" type="button" aria-label={t('web.reminders')} onClick={() => openTab('settings')}>
              <Bell className="h-4 w-4" />
            </Button>
          </div>
        )}
        <div className="min-w-0 flex-1">{screen}</div>
      </div>
      {!store.wide ? mobileNav : null}
      {store.error ? <ConfirmLikeError message={store.error} onClose={() => store.setError(null)} /> : null}
    </div>
  )
}

function ConfirmLikeError({ message, onClose }: { message: string; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <p>{message}</p>
        <Button className="mt-4" type="button" onClick={onClose}>{t('general.ok')}</Button>
      </div>
    </div>
  )
}
