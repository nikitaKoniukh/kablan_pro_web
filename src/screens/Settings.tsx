import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { CURRENCIES, LANGUAGES } from '../domain/enums'
import { buildJsonExport, exportFileName } from '../domain/exportJson'
import { buildReminders } from '../domain/notificationRules'
import { Confirm, Content, PageHeader, Screen, Sheet } from '../ui/components'
import { useState } from 'react'
import { Button, Card, presentMoney } from '../ui/primitives'
import { Initials } from '../ui/visuals'
import { SegmentedControl, Toggle } from '../ui/controls'

export function SettingsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [currencyOpen, setCurrencyOpen] = useState(false)
  const reminders = buildReminders(store.prefs, store.data.projects, store.data.expenses, store.data.invoices, (amount) => presentMoney(store.money(amount)))
  const currency = CURRENCIES.find((item) => item.code === store.prefs.currencyCode)

  return (
    <Screen>
      <PageHeader title={t('settings.title')} />
      <Content className="flex flex-col gap-3">
        <Card className="flex flex-col gap-2">
          <strong>{t('web.reminders')}</strong>
          {!reminders.length ? <p className="text-muted">{t('web.noReminders')}</p> : reminders.map((reminder) => (
            <button key={reminder.id} className="min-h-11 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-start" type="button" onClick={() => {
              if (reminder.projectId) store.openRoute('projects', `project:${reminder.projectId}`)
              if (reminder.invoiceId) store.openRoute('invoices', `invoice:${reminder.invoiceId}`)
            }}>
              <strong>{t(reminder.titleKey)}</strong>
              <div>{t(reminder.bodyKey, reminder.bodyArgs)}</div>
            </button>
          ))}
        </Card>
        <Card className="flex flex-col gap-3">
          <strong>{t('settings.language')}</strong>
          <SegmentedControl
            value={store.prefs.languageCode}
            onChange={(languageCode) => store.setPrefs({ languageCode })}
            options={LANGUAGES.map((item) => ({ id: item.code, label: item.label }))}
          />
        </Card>
        <Card className="flex flex-col gap-3">
          <strong>{t('settings.currency')}</strong>
          <Button variant="secondary" type="button" className="min-h-11 justify-between" onClick={() => setCurrencyOpen(true)}>
            {currency ? t(currency.labelKey) : store.prefs.currencyCode}
          </Button>
        </Card>
        <Card className="flex flex-col gap-2">
          <strong>{t('settings.notifications')}</strong>
          <Toggle checked={store.prefs.invoiceRemindersEnabled} onChange={(invoiceRemindersEnabled) => store.setPrefs({ invoiceRemindersEnabled })} label={t('settings.notifications.invoiceReminders')} />
          <Toggle checked={store.prefs.overdueAlertsEnabled} onChange={(overdueAlertsEnabled) => store.setPrefs({ overdueAlertsEnabled })} label={t('settings.notifications.overdueAlerts')} />
          <Toggle checked={store.prefs.budgetWarningsEnabled} onChange={(budgetWarningsEnabled) => store.setPrefs({ budgetWarningsEnabled })} label={t('settings.notifications.budgetWarnings')} />
          <p className="text-sm text-muted">{t('settings.notificationsFooter')}</p>
        </Card>
        <Card className="flex flex-col gap-2">
          <strong>{t('settings.dataSection')}</strong>
          <div className="flex items-center gap-2">
            <Initials name={store.user?.displayName || store.user?.email || 'KP'} />
            <p>{t('web.signedInAs', { a1: store.user?.email ?? store.user?.displayName ?? '' })}</p>
          </div>
          <Button variant="secondary" type="button" onClick={() => downloadExport()}>{t('settings.exportData')}</Button>
          <Button variant="ghost" type="button" onClick={() => void store.signOutUser()}>{t('web.signOut')}</Button>
          <Button variant="danger" type="button" onClick={() => setConfirmDelete(true)}>{t('web.deleteAccount')}</Button>
        </Card>
        <Card className="flex flex-col gap-2">
          <strong>{t('settings.about')}</strong>
          <div>{t('settings.appVersion')}: 1.3.0</div>
          <a href="https://nikitakoniukh.github.io/KablanProIos" target="_blank" rel="noreferrer">KablanPro</a>
          <Link to="/privacy">{t('web.privacy')}</Link>
          <Link to="/terms">{t('web.terms')}</Link>
          <Link to="/support">{t('web.support')}</Link>
        </Card>
      </Content>
      {currencyOpen ? (
        <Sheet title={t('settings.currency')} onClose={() => setCurrencyOpen(false)}>
          <div className="flex flex-col gap-1">
            {CURRENCIES.map((item) => (
              <button
                key={item.code}
                type="button"
                className={`min-h-11 rounded-2xl px-3 py-3 text-start text-sm ${item.code === store.prefs.currencyCode ? 'bg-brand-soft font-semibold text-brand' : ''}`}
                onClick={() => { store.setPrefs({ currencyCode: item.code }); setCurrencyOpen(false) }}
              >
                {t(item.labelKey)}
              </button>
            ))}
          </div>
        </Sheet>
      ) : null}
      {confirmDelete ? <Confirm message={t('web.deleteAccountConfirm')} onCancel={() => setConfirmDelete(false)} onConfirm={() => void store.deleteAccount().catch((error: Error) => store.setError(error.message))} /> : null}
    </Screen>
  )

  function downloadExport() {
    const blob = new Blob([buildJsonExport(store.data, store.prefs)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = exportFileName()
    link.click()
    URL.revokeObjectURL(url)
  }
}
