import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { buildAnalytics } from '../domain/analytics'
import { categoryLabelKey } from '../domain/enums'
import type { AnalyticsPeriod } from '../domain/types'
import { Content, PageHeader, Screen } from '../ui/components'
import { IncomeExpenseChart, Sparkline } from '../ui/charts'
import { Card, Money, ProgressBar } from '../ui/primitives'
import { Initials, ProjectCover, utilColor } from '../ui/visuals'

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
  const [period, setPeriod] = useState<AnalyticsPeriod>('1Y')
  const stats = useMemo(() => buildAnalytics(period, store.data.projects, store.data.expenses, store.data.invoices), [period, store.data])
  const maxStatus = Math.max(1, stats.totalIncome, stats.pendingIncome, stats.overdueAmount)

  return (
    <Screen>
      <PageHeader kicker={periodLabel(period, t)} title={t('analytics.title')} />
      <Content>
        <div className="mb-3 flex flex-wrap gap-2">
          {PERIODS.map((item) => (
            <button key={item} type="button" className={`rounded-full border px-3 py-1.5 text-sm ${period === item ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`} onClick={() => setPeriod(item)}>
              {periodLabel(item, t)}
            </button>
          ))}
        </div>
        <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Card className="flex items-end justify-between"><div><div className="text-[13px] text-muted">{t('analytics.netBalance')}</div><Money className={`mt-1 block text-xl font-bold ${stats.netBalance >= 0 ? 'text-income' : 'text-expense'}`}>{store.money(stats.netBalance)}</Money></div><Sparkline data={stats.monthlyTrend.map((point) => point.income - point.expenses)} color="#2563EB" /></Card>
          <Card className="flex items-end justify-between"><div><div className="text-[13px] text-muted">{t('analytics.income')}</div><Money className="mt-1 block text-xl font-bold text-income">{store.money(stats.totalIncome)}</Money></div><Sparkline data={stats.monthlyTrend.map((point) => point.income)} color="#10B981" /></Card>
          <Card className="flex items-end justify-between"><div><div className="text-[13px] text-muted">{t('analytics.expenses')}</div><Money className="mt-1 block text-xl font-bold text-expense">{store.money(stats.totalExpenses)}</Money></div><Sparkline data={stats.monthlyTrend.map((point) => point.expenses)} color="#EF4444" /></Card>
          <Card><div className="text-[13px] text-muted">{t('invoice.status.overdue')}</div><Money className="mt-1 block text-xl font-bold text-expense">{store.money(stats.overdueAmount)}</Money></Card>
        </div>
        <Card className="mb-3 min-w-0 overflow-hidden">
          <strong>{t('analytics.incomeVsExpenses')}</strong>
          {!stats.showMonthlyTrend || !stats.monthlyTrend.length ? <p className="mt-2 text-sm text-muted">{t('analytics.noTrendData')}</p> : (
            <IncomeExpenseChart data={stats.monthlyTrend} incomeLabel={t('dashboard.income')} expenseLabel={t('dashboard.expenses')} formatMoney={store.money} />
          )}
        </Card>
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <strong>{t('analytics.invoiceStatus')}</strong>
            {!stats.totalIncome && !stats.pendingIncome && !stats.overdueAmount ? <p className="mt-2 text-sm text-muted">{t('analytics.noInvoices')}</p> : (
              <div className="mt-3 flex flex-col gap-3">
                <StatusRow label={t('invoice.status.paid')} value={store.money(stats.totalIncome)} width={(stats.totalIncome / maxStatus) * 100} color="#10B981" />
                <StatusRow label={t('invoice.status.pending')} value={store.money(stats.pendingIncome)} width={(stats.pendingIncome / maxStatus) * 100} color="#F59E0B" />
                <StatusRow label={t('invoice.status.overdue')} value={store.money(stats.overdueAmount)} width={(stats.overdueAmount / maxStatus) * 100} color="#EF4444" />
              </div>
            )}
          </Card>
          <Card>
            <strong>{t('analytics.expensesByCategory')}</strong>
            {!stats.categoryTotals.length ? <p className="mt-2 text-sm text-muted">{t('analytics.noExpenseData')}</p> : stats.categoryTotals.map((item) => (
              <div key={item.category} className="mt-3">
                <div className="mb-1 flex justify-between text-sm"><span>{t(categoryLabelKey(item.category))}</span><Money>{store.money(item.amount)}</Money></div>
                <ProgressBar value={stats.totalExpenses ? (item.amount / stats.totalExpenses) * 100 : 0} />
              </div>
            ))}
          </Card>
          <Card>
            <strong>{t('analytics.topProjects')}</strong>
            {!stats.topProjects.length ? <p className="mt-2 text-sm text-muted">{t('analytics.noProjectData')}</p> : stats.topProjects.map((item, index) => (
              <div key={item.project.id} className="mt-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">{index + 1}</span>
                  <ProjectCover id={item.project.id} title={item.project.name} className="h-8 w-10 rounded-md" />
                  {item.project.name}
                </span>
                <Money className="text-income">{store.money(item.income)}</Money>
              </div>
            ))}
          </Card>
          <Card>
            <strong>{t('analytics.budgetUtilization')}</strong>
            {!stats.budgetRows.length ? <p className="mt-2 text-sm text-muted">{t('analytics.noProjectData')}</p> : stats.budgetRows.map((item) => (
              <div key={item.project.id} className="mt-3">
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2"><Initials name={item.project.clientName} />{item.project.name}</span>
                  <span>{item.utilization.toFixed(0)}%</span>
                </div>
                <ProgressBar value={item.utilization} color={utilColor(item.utilization)} />
              </div>
            ))}
          </Card>
        </div>
      </Content>
    </Screen>
  )
}

function StatusRow({ label, value, width, color }: { label: string; value: string; width: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><span>{label}</span><Money>{value}</Money></div>
      <ProgressBar value={width} color={color} />
    </div>
  )
}
