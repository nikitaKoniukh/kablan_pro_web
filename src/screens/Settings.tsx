import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { CURRENCIES, LANGUAGES } from '../domain/enums'
import { buildJsonExport, exportFileName } from '../domain/exportJson'
import { buildReminders } from '../domain/notificationRules'
import { Confirm, Content, Field, PageHeader, Screen } from '../ui/components'
import { useState } from 'react'
import { Button, Card, Select } from '../ui/primitives'
import { Initials } from '../ui/visuals'

export function SettingsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const reminders = buildReminders(store.prefs, store.data.projects, store.data.expenses, store.data.invoices, store.money)

  return (
    <Screen>
      <PageHeader title={t('settings.title')} />
      <Content className="flex flex-col gap-3">
        <Card>
          <div className="text-sm text-muted">{t('subscription.currentPlan')}</div>
          <strong>{t('subscription.freePlan')}</strong>
          <p className="text-sm text-muted">{t('web.freePlanNote')}</p>
        </Card>
        <Card className="flex flex-col gap-2">
          <strong>{t('web.reminders')}</strong>
          {!reminders.length ? <p className="text-muted">{t('web.noReminders')}</p> : reminders.map((reminder) => (
            <button key={reminder.id} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-start" type="button" onClick={() => {
              if (reminder.projectId) store.openRoute('projects', `project:${reminder.projectId}`)
              if (reminder.invoiceId) store.openRoute('invoices', `invoice:${reminder.invoiceId}`)
            }}>
              <strong>{t(reminder.titleKey)}</strong>
              <div>{t(reminder.bodyKey, reminder.bodyArgs)}</div>
            </button>
          ))}
        </Card>
        <Card className="flex flex-col gap-3">
          <strong>{t('settings.languageSection')}</strong>
          <Field label={t('settings.language')}>
            <Select value={store.prefs.languageCode} onChange={(e) => store.setPrefs({ languageCode: e.target.value as typeof store.prefs.languageCode })}>
              {LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </Select>
          </Field>
        </Card>
        <Card className="flex flex-col gap-3">
          <strong>{t('settings.currencySection')}</strong>
          <Field label={t('settings.currency')}>
            <Select value={store.prefs.currencyCode} onChange={(e) => store.setPrefs({ currencyCode: e.target.value as typeof store.prefs.currencyCode })}>
              {CURRENCIES.map((item) => <option key={item.code} value={item.code}>{t(item.labelKey)}</option>)}
            </Select>
          </Field>
        </Card>
        <Card className="flex flex-col gap-2">
          <strong>{t('settings.notifications')}</strong>
          <label className="flex items-center gap-2"><input type="checkbox" checked={store.prefs.invoiceRemindersEnabled} onChange={(e) => store.setPrefs({ invoiceRemindersEnabled: e.target.checked })} /> {t('settings.notifications.invoiceReminders')}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={store.prefs.overdueAlertsEnabled} onChange={(e) => store.setPrefs({ overdueAlertsEnabled: e.target.checked })} /> {t('settings.notifications.overdueAlerts')}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={store.prefs.budgetWarningsEnabled} onChange={(e) => store.setPrefs({ budgetWarningsEnabled: e.target.checked })} /> {t('settings.notifications.budgetWarnings')}</label>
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
          <strong>{t('settings.aboutSection')}</strong>
          <div>{t('settings.appVersion')}: 1.3.0</div>
          <a href="https://nikitakoniukh.github.io/KablanProIos" target="_blank" rel="noreferrer">{t('settings.about')}</a>
          <Link to="/privacy">{t('web.privacy')}</Link>
          <Link to="/terms">{t('web.terms')}</Link>
          <Link to="/support">{t('web.support')}</Link>
          <Link to="/delete-account">{t('web.deleteAccount')}</Link>
        </Card>
      </Content>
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
