import {
  BarChart3,
  Bell,
  Briefcase,
  FileText,
  FolderKanban,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  ScanLine,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from './state/store'
import { invoiceStatus } from './domain/calc'
import { buildReminders } from './domain/notificationRules'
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
import { Badge, Button, Money, presentMoney } from './ui/primitives'
import { Initials } from './ui/visuals'
import { cn } from './lib/cn'
import { FeedbackProvider, SuccessToast, useFeedback } from './ui/feedback'
import { ListSkeleton } from './ui/controls'
import { Sheet } from './ui/components'

const TABS: { id: AppTab; key: string }[] = [
  { id: 'projects', key: 'dashboard.title' },
  { id: 'analytics', key: 'tab.analytics' },
  { id: 'invoices', key: 'tab.invoices' },
  { id: 'expenses', key: 'tab.expenses' },
  { id: 'labor', key: 'tab.labor' },
  { id: 'clients', key: 'tab.clients' },
  { id: 'settings', key: 'tab.settings' },
]

const PRIMARY_TABS: AppTab[] = ['projects', 'expenses', 'invoices']
const MORE_TABS: AppTab[] = ['analytics', 'labor', 'clients', 'settings']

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

function LocaleBootstrap() {
  const store = useStore()
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('lang')) return
    if (localStorage.getItem('kablanpro.prefs')) return
    const nav = navigator.language.toLowerCase()
    const detected = nav.startsWith('ru') ? 'ru' : nav.startsWith('en') ? 'en' : nav.startsWith('he') ? 'he' : null
    if (detected && detected !== store.prefs.languageCode) store.setPrefs({ languageCode: detected })
  }, [])
  return null
}

export default function App() {
  return (
    <FeedbackProvider>
      <LocaleBootstrap />
      <Routes>
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/delete-account" element={<DeleteAccountPage />} />
        <Route path="/" element={<AppShell />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <SuccessToast />
    </FeedbackProvider>
  )
}

function AppShell() {
  const store = useStore()
  const { t } = useTranslation()
  const feedback = useFeedback()
  const [moreOpen, setMoreOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  if (!store.authReady) {
    return (
      <div className="mx-auto min-h-dvh max-w-lg px-5 py-10">
        <p className="mb-4 text-muted">{t('web.loading')}</p>
        <ListSkeleton />
      </div>
    )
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
    setAddOpen(false)
    if (store.tab === id) store.popToRoot()
    else store.setTab(id)
  }

  const sideNav = (
    <nav className="sticky top-0 flex h-dvh w-[232px] shrink-0 flex-col overflow-y-auto border-e border-[rgba(15,23,42,0.06)] bg-white/90 px-3 py-5 backdrop-blur-xl">
      <div className="mb-5 flex items-center gap-2 px-2">
        <span className="grid h-9 w-9 place-items-center rounded-2xl bg-brand text-white">
          <FolderKanban className="h-4 w-4" />
        </span>
        <strong className="text-base">KablanPro</strong>
      </div>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={cn(
            'flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-start text-sm text-ink active:scale-[0.98]',
            store.tab === tab.id ? 'bg-brand font-semibold text-white' : 'hover:bg-canvas',
          )}
          onClick={() => openTab(tab.id)}
        >
          <TabIcon id={tab.id} className={store.tab === tab.id ? 'text-white' : 'text-muted'} />
          {t(tab.key)}
        </button>
      ))}
      <div className="mt-auto flex items-center gap-2 rounded-2xl px-2 py-3">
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
      <nav className="fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-20 grid grid-cols-5 items-end rounded-[28px] border border-white/70 bg-white/75 px-1 py-2 shadow-[0_12px_40px_rgba(15,23,42,0.12)] backdrop-blur-xl">
        {PRIMARY_TABS.slice(0, 2).map((id) => {
          const tab = TABS.find((item) => item.id === id)!
          return (
            <button key={id} type="button" className={cn('flex w-full min-w-0 flex-col items-center gap-1 overflow-hidden px-0.5 py-1 text-[10px] leading-tight text-muted active:scale-[0.98]', store.tab === id && 'font-semibold text-brand')} onClick={() => openTab(id)}>
              <TabIcon id={id} className="h-[22px] w-[22px]" />
              <span className="w-full text-center">{t(tab.key)}</span>
            </button>
          )
        })}
        <button type="button" aria-label={t('web.quickAdd')} className="mx-auto -mt-6 grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-[0_10px_24px_rgba(37,99,235,0.35)] active:scale-[0.98]" onClick={() => { setMoreOpen(false); setAddOpen(true) }}>
          <Plus className="h-6 w-6" />
        </button>
        {PRIMARY_TABS.slice(2).map((id) => {
          const tab = TABS.find((item) => item.id === id)!
          return (
            <button key={id} type="button" className={cn('flex w-full min-w-0 flex-col items-center gap-1 overflow-hidden px-0.5 py-1 text-[10px] leading-tight text-muted active:scale-[0.98]', store.tab === id && 'font-semibold text-brand')} onClick={() => openTab(id)}>
              <TabIcon id={id} className="h-[22px] w-[22px]" />
              <span className="w-full text-center">{t(tab.key)}</span>
            </button>
          )
        })}
        <button type="button" className={cn('flex w-full min-w-0 flex-col items-center gap-1 overflow-hidden px-0.5 py-1 text-[10px] leading-tight text-muted active:scale-[0.98]', (MORE_TABS.includes(store.tab) || moreOpen) && 'font-semibold text-brand')} onClick={() => setMoreOpen((open) => !open)}>
          <MoreHorizontal className="h-[22px] w-[22px]" />
          <span className="w-full text-center">{t('web.more')}</span>
        </button>
      </nav>
      {moreOpen ? (
        <Sheet title={t('web.more')} onClose={() => setMoreOpen(false)}>
          <div className="flex flex-col gap-1">
            {MORE_TABS.map((id) => {
              const tab = TABS.find((item) => item.id === id)!
              return (
                <button key={id} type="button" className={cn('flex min-h-11 w-full items-center gap-2.5 rounded-2xl px-3 py-3 text-start text-sm active:scale-[0.98]', store.tab === id && 'bg-brand-soft font-semibold text-brand')} onClick={() => openTab(id)}>
                  <TabIcon id={id} />
                  {t(tab.key)}
                </button>
              )
            })}
          </div>
        </Sheet>
      ) : null}
      {addOpen ? (
        <Sheet title={t('web.quickAdd')} onClose={() => setAddOpen(false)}>
          <div className="flex flex-col gap-2">
            <ActionRow icon={<Wallet className="h-4 w-4" />} label={t('expense.add')} onClick={() => { setAddOpen(false); store.setTab('expenses'); feedback.requestCreate('expense') }} />
            <ActionRow icon={<ScanLine className="h-4 w-4" />} label={t('scan.title')} onClick={() => { setAddOpen(false); store.setTab('expenses'); feedback.requestCreate('scan') }} />
            <ActionRow icon={<FileText className="h-4 w-4" />} label={t('web.newInvoice')} onClick={() => { setAddOpen(false); store.setTab('invoices'); feedback.requestCreate('invoice') }} />
            <ActionRow icon={<FolderKanban className="h-4 w-4" />} label={t('web.newProject')} onClick={() => { setAddOpen(false); store.setTab('projects'); feedback.requestCreate('project') }} />
          </div>
        </Sheet>
      ) : null}
    </>
  )

  return (
    <div className={cn('min-h-dvh bg-canvas', store.wide && 'flex')}>
      {store.wide ? sideNav : null}
      <div className={cn('flex min-h-dvh min-w-0 flex-1 flex-col', !store.wide && 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]')}>
        {store.wide ? (
          <div className="flex items-center justify-between gap-3 px-7 pt-5">
            <div className="min-w-0 truncate text-sm font-medium text-muted">{store.user.displayName || store.user.email}</div>
            <div className="flex items-center gap-2">
              <Button variant="icon" type="button" aria-label={t('web.reminders')} onClick={() => setNotesOpen(true)}>
                <Bell className="h-4 w-4" />
              </Button>
              <div className="rounded-2xl border border-[rgba(15,23,42,0.06)] bg-white px-3 py-2 text-sm text-muted">
                {new Intl.DateTimeFormat(store.locale, { month: 'long', year: 'numeric' }).format(Date.now())}
              </div>
            </div>
          </div>
        ) : store.tab === 'projects' && store.stack.length === 0 ? (
          <div className="flex items-center justify-between px-5 pt-4">
            <strong>{t('dashboard.title')}</strong>
            <Button variant="icon" type="button" aria-label={t('web.reminders')} onClick={() => setNotesOpen(true)}>
              <Bell className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-end px-5 pt-4">
            <Button variant="icon" type="button" aria-label={t('web.reminders')} onClick={() => setNotesOpen(true)}>
              <Bell className="h-4 w-4" />
            </Button>
          </div>
        )}
        <div className="min-w-0 flex-1">{screen}</div>
      </div>
      {!store.wide ? mobileNav : null}
      {notesOpen ? <NotificationsSheet onClose={() => setNotesOpen(false)} /> : null}
      {store.error ? <ConfirmLikeError message={store.error} onClose={() => store.setError(null)} /> : null}
    </div>
  )
}

function NotificationsSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const reminders = buildReminders(store.prefs, store.data.projects, store.data.expenses, store.data.invoices, (amount) => presentMoney(store.money(amount)))
  const attention = store.data.invoices
    .filter((invoice) => {
      const status = invoiceStatus(invoice)
      return status === 'overdue' || status === 'pending'
    })
    .sort((a, b) => a.dueDate - b.dueDate)
  return (
    <Sheet title={t('web.notifications')} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <strong className="text-sm">{t('web.needsAttention')}</strong>
        {!attention.length ? <p className="text-sm text-muted">{t('web.noAttention')}</p> : attention.map((invoice) => {
          const status = invoiceStatus(invoice)
          return (
            <button key={invoice.id} type="button" className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-[rgba(15,23,42,0.06)] bg-canvas px-3 py-3 text-start" onClick={() => { onClose(); store.openRoute('invoices', `invoice:${invoice.id}`) }}>
              <span className="min-w-0">
                <strong className="block truncate">{invoice.clientName}</strong>
                <Badge tone={status === 'overdue' ? 'expense' : 'warning'}>{t(`invoice.status.${status}`)}</Badge>
              </span>
              <Money>{store.money(invoice.amount)}</Money>
            </button>
          )
        })}
        <strong className="text-sm">{t('web.reminders')}</strong>
        {!reminders.length ? <p className="text-sm text-muted">{t('web.noReminders')}</p> : reminders.map((reminder) => (
          <button key={reminder.id} type="button" className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-start" onClick={() => {
            onClose()
            if (reminder.invoiceId) store.openRoute('invoices', `invoice:${reminder.invoiceId}`)
            else if (reminder.projectId) store.openRoute('projects', `project:${reminder.projectId}`)
          }}>
            <strong>{t(reminder.titleKey)}</strong>
            <div className="text-sm">{t(reminder.bodyKey, reminder.bodyArgs)}</div>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center p-6 text-start">
      <h1 className="m-0 text-3xl font-semibold">{t('web.notFoundTitle')}</h1>
      <p className="text-muted">{t('web.notFoundBody')}</p>
      <Link className="inline-flex min-h-11 items-center font-semibold" to="/">{t('web.returnHome')}</Link>
    </div>
  )
}

function ActionRow({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" className="flex items-center gap-3 rounded-2xl border border-[rgba(15,23,42,0.06)] bg-canvas px-4 py-3 text-start text-sm font-semibold active:scale-[0.98]" onClick={onClick}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-brand">{icon}</span>
      {label}
    </button>
  )
}

function ConfirmLikeError({ message, onClose }: { message: string; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl border border-[rgba(15,23,42,0.06)] bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <p>{message}</p>
        <Button className="mt-4" type="button" onClick={onClose}>{t('general.ok')}</Button>
      </div>
    </div>
  )
}
