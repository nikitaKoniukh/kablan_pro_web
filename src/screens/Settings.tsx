import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { CURRENCIES, LANGUAGES } from '../domain/enums'
import { buildJsonExport, exportFileName } from '../domain/exportJson'
import { buildReminders } from '../domain/notificationRules'
import { Confirm, Field, PageHeader } from '../ui/components'
import { useState } from 'react'

export function SettingsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const reminders = buildReminders(store.prefs, store.data.projects, store.data.expenses, store.data.invoices, store.money)

  return (
    <div className="screen">
      <PageHeader title={t('settings.title')} />
      <div className="content stack">
        <div className="card">
          <div className="muted">{t('subscription.currentPlan')}</div>
          <strong>{t('subscription.freePlan')}</strong>
          <p className="muted">{t('web.freePlanNote')}</p>
        </div>
        <div className="card stack">
          <strong>{t('web.reminders')}</strong>
          {!reminders.length ? <p className="muted">{t('web.noReminders')}</p> : reminders.map((reminder) => (
            <button key={reminder.id} className="reminder" type="button" onClick={() => {
              if (reminder.projectId) store.openRoute('projects', `project:${reminder.projectId}`)
              if (reminder.invoiceId) store.openRoute('invoices', `invoice:${reminder.invoiceId}`)
            }}>
              <strong>{t(reminder.titleKey)}</strong>
              <div>{t(reminder.bodyKey, reminder.bodyArgs)}</div>
            </button>
          ))}
        </div>
        <div className="card stack">
          <strong>{t('settings.languageSection')}</strong>
          <Field label={t('settings.language')}>
            <select value={store.prefs.languageCode} onChange={(e) => store.setPrefs({ languageCode: e.target.value as typeof store.prefs.languageCode })}>
              {LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </select>
          </Field>
        </div>
        <div className="card stack">
          <strong>{t('settings.currencySection')}</strong>
          <Field label={t('settings.currency')}>
            <select value={store.prefs.currencyCode} onChange={(e) => store.setPrefs({ currencyCode: e.target.value as typeof store.prefs.currencyCode })}>
              {CURRENCIES.map((item) => <option key={item.code} value={item.code}>{t(item.labelKey)}</option>)}
            </select>
          </Field>
        </div>
        <div className="card stack">
          <strong>{t('settings.notifications')}</strong>
          <label className="check"><input type="checkbox" checked={store.prefs.invoiceRemindersEnabled} onChange={(e) => store.setPrefs({ invoiceRemindersEnabled: e.target.checked })} /> {t('settings.notifications.invoiceReminders')}</label>
          <label className="check"><input type="checkbox" checked={store.prefs.overdueAlertsEnabled} onChange={(e) => store.setPrefs({ overdueAlertsEnabled: e.target.checked })} /> {t('settings.notifications.overdueAlerts')}</label>
          <label className="check"><input type="checkbox" checked={store.prefs.budgetWarningsEnabled} onChange={(e) => store.setPrefs({ budgetWarningsEnabled: e.target.checked })} /> {t('settings.notifications.budgetWarnings')}</label>
          <p className="muted">{t('settings.notificationsFooter')}</p>
        </div>
        <div className="card stack">
          <strong>{t('settings.dataSection')}</strong>
          <p>{t('web.signedInAs', { a1: store.user?.email ?? store.user?.displayName ?? '' })}</p>
          <button className="ghost-btn" type="button" onClick={() => downloadExport()}>{t('settings.exportData')}</button>
          <button className="text-btn" type="button" onClick={() => void store.signOutUser()}>{t('web.signOut')}</button>
          <button className="danger-btn" type="button" onClick={() => setConfirmDelete(true)}>{t('web.deleteAccount')}</button>
        </div>
        <div className="card stack">
          <strong>{t('settings.aboutSection')}</strong>
          <div>{t('settings.appVersion')}: 1.3.0</div>
          <a href="https://nikitakoniukh.github.io/KablanProIos" target="_blank" rel="noreferrer">{t('settings.about')}</a>
          <Link to="/privacy">{t('web.privacy')}</Link>
          <Link to="/terms">{t('web.terms')}</Link>
          <Link to="/support">{t('web.support')}</Link>
          <Link to="/delete-account">{t('web.deleteAccount')}</Link>
        </div>
      </div>
      {confirmDelete ? <Confirm message={t('web.deleteAccountConfirm')} onCancel={() => setConfirmDelete(false)} onConfirm={() => void store.deleteAccount().catch((error: Error) => store.setError(error.message))} /> : null}
    </div>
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
