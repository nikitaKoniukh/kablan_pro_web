import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { buildAnalytics } from '../domain/analytics'
import { categoryLabelKey } from '../domain/enums'
import type { AnalyticsPeriod } from '../domain/types'

const PERIODS: AnalyticsPeriod[] = ['7D', '30D', '90D', '1Y', 'All']

export function AnalyticsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const [period, setPeriod] = useState<AnalyticsPeriod>('30D')
  const stats = useMemo(() => buildAnalytics(period, store.data.projects, store.data.expenses, store.data.invoices), [period, store.data])
  const maxTrend = Math.max(1, ...stats.monthlyTrend.flatMap((point) => [point.income, point.expenses]))

  return (
    <div>
      <div className="topbar"><h1>{t('analytics.title')}</h1></div>
      <div className="content">
        <div className="segment">
          {PERIODS.map((item) => <button key={item} className={period === item ? 'active' : ''} onClick={() => setPeriod(item)}>{item}</button>)}
        </div>
        <div className="kpi" style={{ marginTop: 12 }}>
          <div className="card"><div className="muted">{t('analytics.netBalance')}</div><strong className={stats.netBalance >= 0 ? 'green' : 'red'}>{store.money(stats.netBalance)}</strong></div>
          <div className="card"><div className="muted">{t('invoice.status.overdue')}</div><strong className={stats.overdueAmount ? 'red' : ''}>{store.money(stats.overdueAmount)}</strong></div>
        </div>
        <div className="card">
          <strong>{t('analytics.incomeVsExpenses')}</strong>
          <div className="row"><span className="green">{store.money(stats.totalIncome)}</span><span className="red">{store.money(stats.totalExpenses)}</span></div>
        </div>
        {stats.showMonthlyTrend ? (
          <div className="card">
            <strong>{t('analytics.monthlyTrend')}</strong>
            {stats.monthlyTrend.map((point) => (
              <div key={point.label} className="bar-row">
                <span>{point.label}</span>
                <div>
                  <div className="bar"><span style={{ width: `${(point.income / maxTrend) * 100}%`, background: '#34C759' }} /></div>
                  <div className="bar"><span style={{ width: `${(point.expenses / maxTrend) * 100}%`, background: '#FF3B30' }} /></div>
                </div>
                <span />
              </div>
            ))}
          </div>
        ) : null}
        <div className="card">
          <strong>{t('analytics.expensesByCategory')}</strong>
          {stats.categoryTotals.map((item) => (
            <div key={item.category} className="bar-row">
              <span>{t(categoryLabelKey(item.category))}</span>
              <div className="bar"><span style={{ width: `${stats.totalExpenses ? (item.amount / stats.totalExpenses) * 100 : 0}%`, background: item.color }} /></div>
              <span>{store.money(item.amount)}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <strong>{t('analytics.invoiceStatus')}</strong>
          <div className="row"><span className="green">{t('invoice.status.paid')} {store.money(stats.totalIncome)}</span><span className="orange">{t('invoice.status.pending')} {store.money(stats.pendingIncome)}</span><span className="red">{t('invoice.status.overdue')} {store.money(stats.overdueAmount)}</span></div>
        </div>
        <div className="card">
          <strong>{t('analytics.topProjects')}</strong>
          {stats.topProjects.map((item, index) => (
            <div key={item.project.id} className="row"><span>{index + 1}. {item.project.name}</span><span className="green">{store.money(item.income)}</span></div>
          ))}
        </div>
        <div className="card">
          <strong>{t('analytics.budgetUtilization')}</strong>
          {stats.budgetRows.map((item) => (
            <div key={item.project.id} className="bar-row">
              <span>{item.project.name}</span>
              <div className="bar"><span style={{ width: `${Math.min(100, item.utilization)}%`, background: item.color }} /></div>
              <span>{item.utilization.toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
