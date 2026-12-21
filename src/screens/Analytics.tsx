import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { buildAnalytics } from '../domain/analytics'
import { categoryLabelKey } from '../domain/enums'
import type { AnalyticsPeriod } from '../domain/types'
import { PageHeader } from '../ui/components'
import { utilColor } from '../ui/visuals'

const PERIODS: AnalyticsPeriod[] = ['7D', '30D', '90D', '1Y', 'All']

function periodLabel(period: AnalyticsPeriod, t: (key: string) => string): string {
  if (period === 'All') return t('All')
  if (period === '1Y') return t('subscription.perYear')
  const count = period === '7D' ? 7 : period === '30D' ? 30 : 90
  return `${count} ${t('labor.daysUnit')}`
}

export function AnalyticsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const [period, setPeriod] = useState<AnalyticsPeriod>('30D')
  const stats = useMemo(() => buildAnalytics(period, store.data.projects, store.data.expenses, store.data.invoices), [period, store.data])
  const maxTrend = Math.max(1, ...stats.monthlyTrend.flatMap((point) => [point.income, point.expenses]))
  const maxStatus = Math.max(1, stats.totalIncome, stats.pendingIncome, stats.overdueAmount)

  return (
    <div className="screen">
      <PageHeader kicker={periodLabel(period, t)} title={t('analytics.title')} />
      <div className="content">
        <div className="chips">
          {PERIODS.map((item) => <button key={item} type="button" className={period === item ? 'active' : ''} onClick={() => setPeriod(item)}>{periodLabel(item, t)}</button>)}
        </div>
        <div className="kpi-row">
          <div className="kpi-card"><div className="label">{t('analytics.netBalance')}</div><div className={`value money ${stats.netBalance >= 0 ? 'green' : 'red'}`}>{store.money(stats.netBalance)}</div></div>
          <div className="kpi-card"><div className="label">{t('analytics.income')}</div><div className="value money green">{store.money(stats.totalIncome)}</div></div>
          <div className="kpi-card"><div className="label">{t('analytics.expenses')}</div><div className="value money red">{store.money(stats.totalExpenses)}</div></div>
          <div className="kpi-card"><div className="label">{t('invoice.status.overdue')}</div><div className="value money orange">{store.money(stats.overdueAmount)}</div></div>
        </div>
        <div className="analytics-grid">
          <div className="card">
            <strong>{t('analytics.invoiceStatus')}</strong>
            {!stats.totalIncome && !stats.pendingIncome && !stats.overdueAmount ? <p className="muted">{t('analytics.noInvoices')}</p> : (
              <>
                <div className="bar-row">
                  <span>{t('invoice.status.paid')}</span>
                  <div className="bar"><span style={{ width: `${(stats.totalIncome / maxStatus) * 100}%`, background: 'var(--income)' }} /></div>
                  <span className="money green">{store.money(stats.totalIncome)}</span>
                </div>
                <div className="bar-row">
                  <span>{t('invoice.status.pending')}</span>
                  <div className="bar"><span style={{ width: `${(stats.pendingIncome / maxStatus) * 100}%`, background: 'var(--warning)' }} /></div>
                  <span className="money orange">{store.money(stats.pendingIncome)}</span>
                </div>
                <div className="bar-row">
                  <span>{t('invoice.status.overdue')}</span>
                  <div className="bar"><span style={{ width: `${(stats.overdueAmount / maxStatus) * 100}%`, background: 'var(--expense)' }} /></div>
                  <span className="money red">{store.money(stats.overdueAmount)}</span>
                </div>
              </>
            )}
          </div>
          <div className="card">
            <strong>{t('analytics.monthlyTrend')}</strong>
            {!stats.showMonthlyTrend || !stats.monthlyTrend.length ? <p className="muted">{t('analytics.noTrendData')}</p> : stats.monthlyTrend.map((point) => (
              <div key={point.label} className="trend-row">
                <span>{point.label}</span>
                <div className="trend-bars">
                  <div className="bar-line">
                    <span className="money green">{store.money(point.income)}</span>
                    <div className="bar"><span style={{ width: `${(point.income / maxTrend) * 100}%`, background: 'var(--income)' }} /></div>
                  </div>
                  <div className="bar-line">
                    <span className="money red">{store.money(point.expenses)}</span>
                    <div className="bar"><span style={{ width: `${(point.expenses / maxTrend) * 100}%`, background: 'var(--expense)' }} /></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="card">
            <strong>{t('analytics.expensesByCategory')}</strong>
            {!stats.categoryTotals.length ? <p className="muted">{t('analytics.noExpenseData')}</p> : stats.categoryTotals.map((item) => (
              <div key={item.category} className="bar-row">
                <span className={`cat-${item.category.toLowerCase()}`}>{t(categoryLabelKey(item.category))}</span>
                <div className="bar"><span style={{ width: `${stats.totalExpenses ? (item.amount / stats.totalExpenses) * 100 : 0}%`, background: 'var(--accent)' }} /></div>
                <span className="money">{store.money(item.amount)}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <strong>{t('analytics.topProjects')}</strong>
            {!stats.topProjects.length ? <p className="muted">{t('analytics.noProjectData')}</p> : stats.topProjects.map((item, index) => (
              <div key={item.project.id} className="row" style={{ marginTop: 10 }}>
                <span className="client-cell"><span className="rank">{index + 1}</span>{item.project.name}</span>
                <span className="money green">{store.money(item.income)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <strong>{t('analytics.budgetUtilization')}</strong>
          {!stats.budgetRows.length ? <p className="muted">{t('analytics.noProjectData')}</p> : stats.budgetRows.map((item) => (
            <div key={item.project.id} className="bar-row">
              <span>{item.project.name}</span>
              <div className="bar"><span style={{ width: `${Math.min(100, item.utilization)}%`, background: utilColor(item.utilization) }} /></div>
              <span className="money">{item.utilization.toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
