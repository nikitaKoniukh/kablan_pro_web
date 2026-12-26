import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { buildAnalytics } from '../domain/analytics'
import { displayUtilization, progressShare } from '../domain/calc'
import { categoryLabelKey } from '../domain/enums'
import type { AnalyticsPeriod } from '../domain/types'
import { Content, PageHeader, Screen } from '../ui/components'
import { IncomeExpenseChart, Sparkline } from '../ui/charts'
import { Card, Money, ProgressBar } from '../ui/primitives'
import { PeriodPicker } from '../ui/controls'
import { Initials, ProjectCover, utilColor } from '../ui/visuals'

type DashPeriod = '1M' | '3M' | '6M' | '1Y' | 'ALL'

const PERIODS: { id: DashPeriod; label: string }[] = [
  { id: '1M', label: '1M' },
  { id: '3M', label: '3M' },
  { id: '6M', label: '6M' },
  { id: '1Y', label: '1Y' },
  { id: 'ALL', label: 'ALL' },
]

function toAnalyticsPeriod(period: DashPeriod): AnalyticsPeriod {
  if (period === '1M') return '30D'
  if (period === '3M') return '90D'
  if (period === '6M') return '6M'
  if (period === '1Y') return '1Y'
  return 'All'
}

export function AnalyticsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const [period, setPeriod] = useState<DashPeriod>('1Y')
  const stats = useMemo(() => {
    return buildAnalytics(toAnalyticsPeriod(period), store.data.projects, store.data.expenses, store.data.invoices)
  }, [period, store.data])
  const maxStatus = Math.max(1, Math.abs(stats.totalIncome), Math.abs(stats.pendingIncome), Math.abs(stats.overdueAmount))

  return (
    <Screen>
      <PageHeader kicker={period} title={t('analytics.title')} />
      <Content>
        <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Card className="flex min-w-0 flex-col gap-2 p-3"><div className="text-[13px] text-muted">{t('analytics.netBalance')}</div><Money className={`block truncate text-lg font-bold ${stats.netBalance >= 0 ? 'text-income' : 'text-expense'}`}>{store.money(stats.netBalance)}</Money><div className="flex justify-end"><Sparkline data={stats.monthlyTrend.map((point) => point.income - point.expenses)} color="#2563EB" /></div></Card>
          <Card className="flex min-w-0 flex-col gap-2 p-3"><div className="text-[13px] text-muted">{t('analytics.income')}</div><Money className={`block truncate text-lg font-bold ${stats.totalIncome < 0 ? 'text-expense' : 'text-income'}`} amount={stats.totalIncome}>{store.money(stats.totalIncome)}</Money><div className="flex justify-end"><Sparkline data={stats.monthlyTrend.map((point) => point.income)} color="#10B981" /></div></Card>
          <Card className="flex min-w-0 flex-col gap-2 p-3"><div className="text-[13px] text-muted">{t('analytics.expenses')}</div><Money className="block truncate text-lg font-bold text-expense" amount={stats.totalExpenses}>{store.money(stats.totalExpenses)}</Money><div className="flex justify-end"><Sparkline data={stats.monthlyTrend.map((point) => point.expenses)} color="#EF4444" /></div></Card>
          <Card className="p-3"><div className="text-[13px] text-muted">{t('invoice.status.overdue')}</div><Money className="mt-1 block text-lg font-bold text-expense">{store.money(stats.overdueAmount)}</Money></Card>
        </div>
        <Card className="mb-3 min-w-0 overflow-hidden">
          <strong>{t('analytics.incomeVsExpenses')}</strong>
          {!stats.showMonthlyTrend || !stats.monthlyTrend.length ? <p className="mt-2 text-sm text-muted">{t('analytics.noTrendData')}</p> : (
            <IncomeExpenseChart data={stats.monthlyTrend} incomeLabel={t('dashboard.income')} expenseLabel={t('dashboard.expenses')} formatMoney={store.money} locale={store.locale} />
          )}
          <PeriodPicker value={period} onChange={setPeriod} options={PERIODS} />
        </Card>
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <strong>{t('analytics.invoiceStatus')}</strong>
            {!stats.totalIncome && !stats.pendingIncome && !stats.overdueAmount ? <p className="mt-2 text-sm text-muted">{t('analytics.noInvoices')}</p> : (
              <div className="mt-3 flex flex-col gap-3">
                <StatusRow label={t('invoice.status.paid')} value={store.money(stats.totalIncome)} width={(Math.abs(stats.totalIncome) / maxStatus) * 100} color={stats.totalIncome < 0 ? '#EF4444' : '#10B981'} />
                <StatusRow label={t('invoice.status.pending')} value={store.money(stats.pendingIncome)} width={(Math.abs(stats.pendingIncome) / maxStatus) * 100} color="#F59E0B" />
                <StatusRow label={t('invoice.status.overdue')} value={store.money(stats.overdueAmount)} width={(Math.abs(stats.overdueAmount) / maxStatus) * 100} color="#EF4444" />
              </div>
            )}
          </Card>
          <Card>
            <strong>{t('analytics.expensesByCategory')}</strong>
            {!stats.categoryTotals.length ? <p className="mt-2 text-sm text-muted">{t('analytics.noExpenseData')}</p> : stats.categoryTotals.map((item) => (
              <div key={item.category} className="mt-3">
                <div className="mb-1 flex justify-between text-sm"><span>{t(categoryLabelKey(item.category))}</span><Money amount={item.amount}>{store.money(item.amount)}</Money></div>
                <ProgressBar value={Math.max(0, progressShare(item.amount, stats.totalExpenses))} />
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
                <Money className={item.income < 0 ? 'text-expense' : 'text-income'} amount={item.income}>{store.money(item.income)}</Money>
              </div>
            ))}
          </Card>
          <Card>
            <strong>{t('analytics.budgetUtilization')}</strong>
            {!stats.budgetRows.length ? <p className="mt-2 text-sm text-muted">{t('analytics.noProjectData')}</p> : stats.budgetRows.map((item) => (
              <div key={item.project.id} className="mt-3">
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2"><Initials name={item.project.clientName} />{item.project.name}</span>
                  <span className="bidi-isolate" dir="ltr">{displayUtilization(item.utilization).toFixed(0)}%</span>
                </div>
                <ProgressBar value={displayUtilization(item.utilization)} color={utilColor(displayUtilization(item.utilization))} />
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
