import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { Button, Card } from '../ui/primitives'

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
    <div className="relative mx-auto flex min-h-dvh max-w-lg flex-col justify-center p-6">
      <Button variant="ghost" type="button" className="absolute end-6 top-6 min-h-11" onClick={() => setPrefs({ hasSeenOnboarding: true })}>{t('onboarding.skip')}</Button>
      <Card className="flex flex-col gap-3 p-7">
        <h1 className="m-0 text-3xl font-semibold tracking-tight">{t(PAGES[page][0])}</h1>
        <p>{t(PAGES[page][1])}</p>
        <div className="flex gap-1.5" aria-hidden="true">
          {PAGES.map((item, index) => <span key={item[0]} className={`h-2 rounded-full ${index === page ? 'w-5 bg-brand' : 'w-2 bg-line'}`} />)}
        </div>
        <p className="text-sm text-muted">{t('onboarding.pageIndicator.label', { a1: page + 1, a2: PAGES.length })}</p>
        <div className="flex items-center justify-between">
          <Button variant="ghost" type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('onboarding.back')}</Button>
          <Button type="button" onClick={() => last ? setPrefs({ hasSeenOnboarding: true }) : setPage(page + 1)}>
            {last ? t('onboarding.getStarted') : t('onboarding.next')}
          </Button>
        </div>
      </Card>
    </div>
  )
}
