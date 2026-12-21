import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'

const PAGES = [
  ['onboarding.trackProjects.title', 'onboarding.trackProjects.description'],
  ['onboarding.logExpenses.title', 'onboarding.logExpenses.description'],
  ['onboarding.createInvoices.title', 'onboarding.createInvoices.description'],
  ['onboarding.manageWorkers.title', 'onboarding.manageWorkers.description'],
  ['onboarding.financialAnalytics.title', 'onboarding.financialAnalytics.description'],
] as const

export function Onboarding() {
  const { t } = useTranslation()
  const { setPrefs } = useStore()
  const [page, setPage] = useState(0)
  const last = page === PAGES.length - 1
  return (
    <div className="onboarding">
      <div className="onboarding-card stack">
        <button className="text-btn" type="button" onClick={() => setPrefs({ hasSeenOnboarding: true })}>{t('onboarding.skip')}</button>
        <h1>{t(PAGES[page][0])}</h1>
        <p>{t(PAGES[page][1])}</p>
        <div className="step-dots" aria-hidden="true">
          {PAGES.map((item, index) => <span key={item[0]} className={index === page ? 'active' : ''} />)}
        </div>
        <p className="muted">{t('onboarding.pageIndicator.label', { a1: page + 1, a2: PAGES.length })}</p>
        <div className="row">
          <button className="text-btn" type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('onboarding.back')}</button>
          <button className="primary-btn" type="button" onClick={() => last ? setPrefs({ hasSeenOnboarding: true }) : setPage(page + 1)}>
            {last ? t('onboarding.getStarted') : t('onboarding.next')}
          </button>
        </div>
      </div>
    </div>
  )
}
