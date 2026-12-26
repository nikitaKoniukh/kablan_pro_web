import { MoreHorizontal, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, BackBar, Confirm, Content, DateField, EmptyState, Field, PageHeader, SaveButton, Screen, SearchBox, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { balance, budgetUtilization, categoryTotals, displayUtilization, invoiceNeedsAttention, parseCurrencyInput, positiveDecimalInput, progressShare, remainingBudgetDisplay, totalExpenses, totalIncome } from '../domain/calc'
import { buildAnalytics } from '../domain/analytics'
import { generateProjectExportText } from '../domain/projectExport'
import { deleteProjectCascade, ensureClientByName, saveInvoice, saveProject } from '../data/repo'
import { ExpenseForm, ScanFlow } from './Expenses'
import { InvoiceForm } from './Invoices'
import type { Invoice, Project } from '../domain/types'
import { categoryLabelKey } from '../domain/enums'
import { IncomeExpenseChart } from '../ui/charts'
import { Badge, Button, Card, Input, Money, presentMoney, ProgressBar, Select, Textarea } from '../ui/primitives'
import { ExpenseBadges, Initials, InvoiceBadges, ProjectCover, ReceiptThumb, statusTone, utilColor } from '../ui/visuals'
import { PeriodPicker, SegmentedControl, Toggle, TrendPill } from '../ui/controls'
import { useFeedback } from '../ui/feedback'

type DashPeriod = '1M' | '3M' | '6M' | '1Y' | 'ALL'
type DashSeg = 'overview' | 'projects'

const PERIODS: { id: DashPeriod; label: string }[] = [
  { id: '1M', label: '1M' },
  { id: '3M', label: '3M' },
  { id: '6M', label: '6M' },
  { id: '1Y', label: '1Y' },
  { id: 'ALL', label: 'ALL' },
]

function monthBounds(offset: number) {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1).getTime()
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1).getTime()
  return { start, end }
}

function pctDelta(current: number, previous: number): string {
  if (!previous) return current ? '+100%' : '0%'
  const value = ((current - previous) / previous) * 100
  const rounded = Math.round(value)
  return `${rounded > 0 ? '+' : ''}${rounded}%`
}

function chartSeries(period: DashPeriod, store: ReturnType<typeof useStore>) {
  if (period === '1M') return buildAnalytics('30D', store.data.projects, store.data.expenses, store.data.invoices)
  if (period === '3M') return buildAnalytics('90D', store.data.projects, store.data.expenses, store.data.invoices)
  if (period === '6M') return buildAnalytics('6M', store.data.projects, store.data.expenses, store.data.invoices)
  if (period === '1Y') return buildAnalytics('1Y', store.data.projects, store.data.expenses, store.data.invoices)
  return buildAnalytics('All', store.data.projects, store.data.expenses, store.data.invoices)
}

export function ProjectsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [addingExpense, setAddingExpense] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [period, setPeriod] = useState<DashPeriod>('1Y')
  const [segment, setSegment] = useState<DashSeg>('overview')
  const [selected, setSelected] = useState<Project | null>(null)
  const [reviewInvoice, setReviewInvoice] = useState<Invoice | null>(null)

  useEffect(() => {
    if (feedback.createKind === 'project') {
      setCreating(true)
      feedback.consumeCreate()
    }
    if (feedback.createKind === 'expense') {
      setAddingExpense(true)
      feedback.consumeCreate()
    }
    if (feedback.createKind === 'scan') {
      setScanning(true)
      feedback.consumeCreate()
    }
  }, [feedback.createKind])

  const projects = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...store.data.projects]
      .filter((project) => !q || project.name.toLowerCase().includes(q) || project.clientName.toLowerCase().includes(q))
      .sort((a, b) => b.createdDate - a.createdDate)
  }, [store.data.projects, query])

  const stats = useMemo(() => chartSeries(period, store), [period, store])
  const kpis = useMemo(() => {
    const thisMonth = monthBounds(0)
    const lastMonth = monthBounds(-1)
    const totalBalance = store.data.projects.reduce((sum, project) => sum + balance(project.id, store.data.expenses, store.data.invoices), 0)
      + store.data.invoices.filter((invoice) => invoice.isPaid && !invoice.projectId).reduce((sum, invoice) => sum + invoice.amount, 0)
      - store.data.expenses.filter((expense) => !expense.projectId).reduce((sum, expense) => sum + expense.amount, 0)
    const incomeNow = store.data.invoices.filter((invoice) => invoice.isPaid && invoice.createdDate >= thisMonth.start && invoice.createdDate < thisMonth.end).reduce((sum, invoice) => sum + invoice.amount, 0)
    const incomePrev = store.data.invoices.filter((invoice) => invoice.isPaid && invoice.createdDate >= lastMonth.start && invoice.createdDate < lastMonth.end).reduce((sum, invoice) => sum + invoice.amount, 0)
    const expNow = store.data.expenses.filter((expense) => expense.date >= thisMonth.start && expense.date < thisMonth.end).reduce((sum, expense) => sum + expense.amount, 0)
    const expPrev = store.data.expenses.filter((expense) => expense.date >= lastMonth.start && expense.date < lastMonth.end).reduce((sum, expense) => sum + expense.amount, 0)
    return { totalBalance, incomeNow, incomePrev, expNow, expPrev }
  }, [store.data])

  const attention = useMemo(() => {
    const invoices = store.data.invoices
      .filter((invoice) => invoiceNeedsAttention(invoice))
      .sort((a, b) => a.dueDate - b.dueDate)
    const recent = [...store.data.expenses].sort((a, b) => b.date - a.date).slice(0, 2)
    return { invoices, recent }
  }, [store.data])

  if (route?.startsWith('project:')) {
    const project = store.data.projects.find((item) => item.id === route.slice(8))
    if (project) return <ProjectDetail project={project} />
  }

  const openCreate = () => setCreating(true)
  const trend = stats.monthlyTrend
  const displayName = store.user?.displayName?.split(' ')[0] || store.user?.email || ''

  return (
    <Screen>
      {store.wide ? (
        <PageHeader kicker={displayName || t('web.account')} title={t('dashboard.title')} />
      ) : null}
      <Content>
        <div className="hero-balance mb-4 overflow-hidden rounded-[28px] p-5 text-white shadow-[0_18px_40px_rgba(37,99,235,0.22)] max-md:p-4">
          <div className="text-sm text-white/80">{t('dashboard.totalBalance')}</div>
          <Money className="mt-1 block text-[32px] font-bold tracking-tight md:text-[34px]">{store.money(kpis.totalBalance)}</Money>
          <div className="mt-4 flex gap-2">
            <TrendPill label={t('dashboard.income')} value={store.money(kpis.incomeNow)} delta={pctDelta(kpis.incomeNow, kpis.incomePrev)} positive={kpis.incomeNow >= kpis.incomePrev} />
            <TrendPill label={t('dashboard.expenses')} value={store.money(kpis.expNow)} delta={pctDelta(kpis.expNow, kpis.expPrev)} positive={kpis.expNow <= kpis.expPrev} />
          </div>
        </div>

        <SegmentedControl
          className="mb-4"
          value={segment}
          onChange={setSegment}
          options={[{ id: 'overview', label: t('web.overview') }, { id: 'projects', label: t('web.projectsSeg') }]}
        />

        {segment === 'overview' ? (
          <>
            <Card className="mb-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <strong>{t('web.toReview')}</strong>
                <span className="text-xs text-muted">{t('web.needsAttention')}</span>
              </div>
              {!attention.invoices.length && !attention.recent.length ? <p className="text-sm text-muted">{t('web.noAttention')}</p> : null}
              {attention.invoices.slice(0, 3).map((invoice) => (
                  <div key={invoice.id} className="flex flex-col gap-2 border-b border-line-soft py-3 last:border-0 md:flex-row md:items-center md:gap-3">
                    <button type="button" className="flex min-w-0 flex-1 items-start gap-2 text-start active:scale-[0.98] md:items-center" onClick={() => setReviewInvoice(invoice)}>
                      <Initials name={invoice.clientName} />
                      <span className="min-w-0">
                        <strong className="block break-words leading-5">{invoice.clientName}</strong>
                        <InvoiceBadges invoice={invoice} />
                      </span>
                    </button>
                    <div className="flex items-center justify-between gap-3 ps-9 md:justify-end md:ps-0">
                      <Money amount={invoice.amount}>{store.money(invoice.amount)}</Money>
                      <Button size="sm" type="button" onClick={() => {
                        void saveInvoice(store.user!.uid, { ...invoice, isPaid: true }).then(() => feedback.showSuccess(t('web.invoicePaid')))
                      }}>{t('web.markPaid')}</Button>
                    </div>
                  </div>
              ))}
              {attention.recent.map((expense) => (
                <button key={expense.id} type="button" className="flex w-full items-center gap-3 py-2 text-start active:scale-[0.98]" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
                  <ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />
                  <span className="min-w-0 flex-1 truncate text-sm">{expense.descriptionText}</span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <Money className="text-sm" amount={expense.amount}>{store.money(expense.amount)}</Money>
                    <ExpenseBadges expense={expense} />
                  </span>
                </button>
              ))}
            </Card>

            {store.wide ? (
              <Card className="mb-5 min-w-0 overflow-hidden">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <strong>{t('analytics.incomeVsExpenses')}</strong>
                  <div className="flex items-center gap-3 text-xs text-muted">
                    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-brand" />{t('dashboard.income')}</span>
                    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-income" />{t('dashboard.expenses')}</span>
                  </div>
                </div>
                {trend.length ? (
                  <IncomeExpenseChart data={trend} incomeLabel={t('dashboard.income')} expenseLabel={t('dashboard.expenses')} formatMoney={store.money} locale={store.locale} />
                ) : (
                  <p className="text-sm text-muted">{t('analytics.noTrendData')}</p>
                )}
                <PeriodPicker value={period} onChange={setPeriod} options={PERIODS} />
              </Card>
            ) : null}
          </>
        ) : null}

        <div className="mb-3 flex items-center justify-between gap-3">
          <strong>{t('project.title')}</strong>
          <div className="flex items-center gap-2">
            {store.wide ? <SearchBox value={query} onChange={setQuery} placeholder={t('Search by name or client')} /> : null}
            {store.wide ? <AddButton label={t('project.add')} onClick={openCreate} /> : null}
          </div>
        </div>
        {!store.wide ? <div className="mb-3"><SearchBox value={query} onChange={setQuery} placeholder={t('Search by name or client')} /></div> : null}

        {!store.data.projects.length ? (
          <EmptyState title={t('project.empty')} action={t('project.add')} onAction={openCreate} />
        ) : !projects.length ? (
          <EmptyState title={t('project.empty')} action={t('web.clearSearch')} onAction={() => setQuery('')} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} onOpen={() => setSelected(project)} />
            ))}
          </div>
        )}
        {!store.wide && segment === 'overview' ? (
          <Card className="mt-5 min-w-0 overflow-hidden">
            <div className="mb-3 flex items-center justify-between gap-3">
              <strong>{t('analytics.incomeVsExpenses')}</strong>
              <div className="flex items-center gap-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-brand" />{t('dashboard.income')}</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-income" />{t('dashboard.expenses')}</span>
              </div>
            </div>
            {trend.length ? (
              <IncomeExpenseChart data={trend} incomeLabel={t('dashboard.income')} expenseLabel={t('dashboard.expenses')} formatMoney={store.money} locale={store.locale} />
            ) : (
              <p className="text-sm text-muted">{t('analytics.noTrendData')}</p>
            )}
            <PeriodPicker value={period} onChange={setPeriod} options={PERIODS} />
          </Card>
        ) : null}
      </Content>
      {creating ? <ProjectForm onClose={() => setCreating(false)} /> : null}
      {addingExpense ? <ExpenseForm onClose={() => setAddingExpense(false)} /> : null}
      {scanning ? <ScanFlow onClose={() => setScanning(false)} /> : null}
      {selected ? <ProjectSheet project={selected} onClose={() => setSelected(null)} /> : null}
      {reviewInvoice ? <InvoiceReviewSheet invoice={reviewInvoice} onClose={() => setReviewInvoice(null)} /> : null}
    </Screen>
  )
}

function ProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const spent = totalExpenses(project.id, store.data.expenses)
  const util = displayUtilization(budgetUtilization(project, store.data.expenses))
  return (
    <button type="button" className="overflow-hidden rounded-3xl border border-[rgba(15,23,42,0.06)] bg-white text-start shadow-[0_10px_28px_rgba(15,23,42,0.05)] transition duration-200 active:scale-[0.98]" onClick={onOpen}>
      <ProjectCover id={project.id} title={project.name} className="h-36 w-full" />
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <strong className="leading-5">{project.name}</strong>
          <Badge tone={statusTone(project.isActive, util)}>{project.isActive ? t('project.active') : t('Inactive')}</Badge>
        </div>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <Initials name={project.clientName} />
          <span>{project.clientName}</span>
        </div>
        {project.budget > 0 ? (
          <div className="mt-3">
            <div className="mb-1 text-xs text-muted">{t('Budget Utilization')}</div>
            <div className="mb-1 flex items-center justify-between gap-2 text-sm">
              <span><Money amount={spent}>{store.money(spent)}</Money> <span className="text-muted">/ <Money>{store.money(project.budget)}</Money></span></span>
              <span className="bidi-isolate font-semibold" dir="ltr">{Math.round(util)}%</span>
            </div>
            <ProgressBar value={util} color={utilColor(util)} />
          </div>
        ) : null}
      </div>
    </button>
  )
}

function ProjectSheet({ project, onClose }: { project: Project; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [menu, setMenu] = useState(false)
  const spent = totalExpenses(project.id, store.data.expenses)
  const income = totalIncome(project.id, store.data.invoices)
  const client = store.data.clients.find((item) => item.name === project.clientName)
  return (
    <>
      <Sheet title={project.name} onClose={onClose} actions={<Button variant="icon" type="button" aria-label={t('web.moreActions')} onClick={() => setMenu((open) => !open)}><MoreHorizontal className="h-4 w-4" /></Button>}>
        <div className="flex flex-col gap-3">
          <ProjectCover id={project.id} title={project.name} className="h-36 w-full rounded-2xl" />
          <div className="flex items-center gap-2"><Initials name={project.clientName} /><span>{project.clientName}</span></div>
          <div className="text-sm text-muted">{t('web.profit')}</div>
          <Money className="text-3xl font-bold">{store.money(income - spent)}</Money>
          <div className="flex justify-between gap-3 text-sm">
            <span>{t('dashboard.income')}: <Money className={income < 0 ? 'text-expense' : 'text-income'} amount={income}>{store.money(income)}</Money></span>
            <span>{t('dashboard.expenses')}: <Money className="text-expense" amount={spent}>{store.money(spent)}</Money></span>
          </div>
          <div>{t('Budget')}: <Money>{store.money(project.budget)}</Money></div>
          <Button type="button" onClick={() => { onClose(); store.push(`project:${project.id}`) }}>{t('web.openProject')}</Button>
          {client?.phone ? <Button variant="secondary" type="button" onClick={() => { window.location.href = `tel:${client.phone}` }}>{t('web.call')}</Button> : null}
          {client?.email ? <Button variant="secondary" type="button" onClick={() => { window.location.href = `mailto:${client.email}` }}>{t('web.email')}</Button> : null}
          {menu ? (
            <div className="flex flex-col gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>
              <Button variant="danger" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</Button>
            </div>
          ) : null}
        </div>
      </Sheet>
      {editing ? <ProjectForm project={project} onClose={() => setEditing(false)} /> : null}
      {deleting ? (
        <Confirm
          message={t('web.deleteProjectConfirm')}
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            void deleteProjectCascade(store.user!.uid, project.id, store.data).catch((error: Error) => store.setError(error.message))
            setDeleting(false)
            onClose()
          }}
        />
      ) : null}
    </>
  )
}

function InvoiceReviewSheet({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  return (
    <Sheet title={invoice.clientName} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Money className="text-3xl font-bold" amount={invoice.amount}>{store.money(invoice.amount)}</Money>
        <InvoiceBadges invoice={invoice} />
        {!invoice.isPaid ? (
          <Button type="button" onClick={() => {
            void saveInvoice(store.user!.uid, { ...invoice, isPaid: true }).then(() => {
              feedback.showSuccess(t('web.invoicePaid'))
              onClose()
            })
          }}>{t('web.markPaid')}</Button>
        ) : null}
      </div>
    </Sheet>
  )
}

function ProjectDetail({ project }: { project: Project }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [addingExpense, setAddingExpense] = useState(false)
  const [addingInvoice, setAddingInvoice] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [menu, setMenu] = useState(false)
  const expenses = store.data.expenses.filter((item) => item.projectId === project.id).sort((a, b) => b.date - a.date)
  const invoices = store.data.invoices.filter((item) => item.projectId === project.id).sort((a, b) => b.createdDate - a.createdDate)
  const categories = categoryTotals(expenses)
  const categoryTotal = categories.reduce((sum, item) => sum + item.amount, 0)
  const spent = totalExpenses(project.id, store.data.expenses)
  const income = totalIncome(project.id, store.data.invoices)
  const util = displayUtilization(budgetUtilization(project, store.data.expenses))
  const client = store.data.clients.find((item) => item.name === project.clientName)
  const paidCount = invoices.filter((item) => item.isPaid).length

  return (
    <Screen>
      <BackBar title={project.name} onBack={store.pop} action={<Button variant="icon" type="button" aria-label={t('web.moreActions')} onClick={() => setMenu((open) => !open)}><MoreHorizontal className="h-4 w-4" /></Button>} />
      <Content className={store.wide ? 'grid grid-cols-[minmax(280px,380px)_1fr] gap-4' : ''}>
        <div className="flex flex-col gap-3">
          <Card>
            <ProjectCover id={project.id} title={project.name} className="mb-3 h-40 w-full rounded-2xl" />
            <div className="mb-3 flex items-center gap-2">
              <Initials name={project.clientName} />
              <div>
                <strong>{project.name}</strong>
                <div className="text-sm text-muted">{project.clientName}</div>
              </div>
            </div>
            <div className="text-sm text-muted">{t('web.profit')}</div>
            <Money className={`block text-3xl font-bold ${income - spent >= 0 ? 'text-income' : 'text-expense'}`}>{store.money(income - spent)}</Money>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-income-soft px-3 py-2">
                <div className="text-xs text-muted">{t('dashboard.income')}</div>
                <Money className={`font-semibold ${income < 0 ? 'text-expense' : 'text-income'}`} amount={income}>{store.money(income)}</Money>
              </div>
              <div className="rounded-2xl bg-expense-soft px-3 py-2">
                <div className="text-xs text-muted">{t('dashboard.expenses')}</div>
                <Money className="font-semibold text-expense" amount={spent}>{store.money(spent)}</Money>
              </div>
            </div>
            <div className={spent > project.budget ? 'text-expense' : ''}>{t('Remaining')}: <Money>{store.money(remainingBudgetDisplay(project, store.data.expenses))}</Money></div>
          </Card>
          <Card className="flex flex-col gap-2">
            {client ? <button className="text-start text-brand" type="button" onClick={() => store.openRoute('clients', `client:${client.id}`)}>{project.clientName}</button> : <div>{project.clientName}</div>}
            <div>{t('Budget')}: <Money>{store.money(project.budget)}</Money></div>
            <div>{project.isActive ? t('project.active') : t('Inactive')}</div>
            <div className="text-muted">{new Date(project.createdDate).toLocaleDateString(store.locale)}</div>
            {project.endDate ? <div>{t('End Date')}: {new Date(project.endDate).toLocaleDateString(store.locale)}</div> : null}
            {project.notes ? <div>{project.notes}</div> : null}
          </Card>
          {project.budget > 0 ? (
            <Card>
              <div>{t('Budget Utilization')}</div>
              <div className="my-2"><ProgressBar value={util} color={utilColor(util)} /></div>
              <div className="bidi-isolate" dir="ltr">{t('{{a1}}% of budget', { a1: util.toFixed(1) })}</div>
            </Card>
          ) : null}
          {categories.length ? (
            <Card>
              <strong>{t('analytics.expensesByCategory')}</strong>
              {categories.map((item) => (
                <div key={item.category} className="mt-2 flex flex-col gap-1">
                  <div className="flex justify-between text-sm">
                    <span>{t(categoryLabelKey(item.category))}</span>
                    <span className="flex items-center gap-1">
                      <Money amount={item.amount}>{store.money(item.amount)}</Money>
                      <span className="bidi-isolate" dir="ltr">({Math.round(Math.max(0, progressShare(item.amount, categoryTotal)))}%)</span>
                    </span>
                  </div>
                  <ProgressBar value={Math.max(0, progressShare(item.amount, categoryTotal))} />
                </div>
              ))}
            </Card>
          ) : null}
          {menu ? (
            <div className="flex gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>
              <Button variant="secondary" type="button" onClick={() => setExporting(true)}>{t('Export Project')}</Button>
              <Button variant="danger" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</Button>
            </div>
          ) : (
            <Button variant="secondary" type="button" onClick={() => setExporting(true)}>{t('Export Project')}</Button>
          )}
        </div>
        <div className="flex flex-col gap-3">
          <Card>
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong>{t('expense.title')}</strong>
              <Money className="text-expense" amount={spent}>{store.money(spent)}</Money>
              <Button variant="icon" type="button" onClick={() => setAddingExpense(true)}><Plus className="h-4 w-4" /></Button>
            </div>
            {!expenses.length ? <button className="text-brand" type="button" onClick={() => setAddingExpense(true)}>{t('Add First Expense')}</button> : null}
            {expenses.map((expense) => (
              <button key={expense.id} className="flex w-full items-center gap-3 border-b border-line-soft py-3 text-start last:border-0 active:scale-[0.98]" type="button" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
                <ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />
                <span className="min-w-0 flex-1 truncate">{expense.descriptionText}</span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <Money amount={expense.amount}>{store.money(expense.amount)}</Money>
                  <ExpenseBadges expense={expense} />
                </span>
              </button>
            ))}
          </Card>
          <Card>
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong>{t('invoice.title')}</strong>
              <Money className={income < 0 ? 'text-expense' : 'text-income'} amount={income}>{store.money(income)}</Money>
              <Button variant="icon" type="button" onClick={() => setAddingInvoice(true)}><Plus className="h-4 w-4" /></Button>
            </div>
            {!invoices.length ? <button className="text-brand" type="button" onClick={() => setAddingInvoice(true)}>{t('Add First Invoice')}</button> : null}
            <div className="text-sm text-muted">{t('{{a1}}/{{a2}} paid', { a1: paidCount, a2: invoices.length })}</div>
            {invoices.map((invoice) => (
              <button key={invoice.id} className="mt-2 flex w-full items-center justify-between rounded-2xl border border-[rgba(15,23,42,0.06)] px-3 py-3 text-start active:scale-[0.98]" type="button" onClick={() => store.openRoute('invoices', `invoice:${invoice.id}`)}>
                <span className="flex min-w-0 items-center gap-2"><Initials name={invoice.clientName} /><span className="truncate">{invoice.clientName}</span></span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <Money amount={invoice.amount}>{store.money(invoice.amount)}</Money>
                  <InvoiceBadges invoice={invoice} />
                </span>
              </button>
            ))}
          </Card>
        </div>
      </Content>
      {editing ? <ProjectForm project={project} onClose={() => setEditing(false)} /> : null}
      {addingExpense ? <ExpenseForm projectId={project.id} onClose={() => setAddingExpense(false)} /> : null}
      {addingInvoice ? <InvoiceForm projectId={project.id} onClose={() => setAddingInvoice(false)} /> : null}
      {exporting ? <ExportSheet project={project} onClose={() => setExporting(false)} /> : null}
      {deleting ? (
        <Confirm
          message={t('web.deleteProjectConfirm')}
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            void deleteProjectCascade(store.user!.uid, project.id, store.data).catch((error: Error) => store.setError(error.message))
            setDeleting(false)
            store.pop()
          }}
        />
      ) : null}
    </Screen>
  )
}

function ProjectForm({ project, onClose }: { project?: Project; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const [name, setName] = useState(project?.name ?? '')
  const [clientName, setClientName] = useState(project?.clientName ?? '')
  const [useExisting, setUseExisting] = useState(false)
  const [budget, setBudget] = useState(project?.budget ? String(project.budget) : '')
  const [hasEnd, setHasEnd] = useState(Boolean(project?.endDate))
  const [endDate, setEndDate] = useState(toDateInput(project?.endDate ?? addDays(Date.now(), 30)))
  const [isActive, setIsActive] = useState(project?.isActive ?? true)
  const [notes, setNotes] = useState(project?.notes ?? '')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [clientNotes, setClientNotes] = useState('')
  const budgetValue = parseCurrencyInput(budget) ?? 0
  const valid = name.trim() && clientName.trim() && budgetValue > 0
  const duplicate = !project && store.data.clients.some((client) => client.name.toLowerCase() === clientName.trim().toLowerCase())
  const spent = project ? totalExpenses(project.id, store.data.expenses) : 0

  return (
    <Sheet title={project ? t('Edit Project') : t('project.newTitle')} variant="form" onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!valid} onClick={() => void save()} />}>
      <div className="flex flex-col gap-3">
        <Field label={t('project.name')}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {!project && store.data.clients.length ? (
          <SegmentedControl
            value={useExisting ? 'existing' : 'new'}
            onChange={(value) => setUseExisting(value === 'existing')}
            options={[{ id: 'new', label: t('Enter Name') }, { id: 'existing', label: t('Select Existing') }]}
          />
        ) : null}
        {useExisting && !project ? (
          <Field label={t('Select a client')}>
            <Select value={clientName} onChange={(e) => setClientName(e.target.value)}>
              <option value="">{t('Select a client')}</option>
              {store.data.clients.map((client) => <option key={client.id} value={client.name}>{client.name}</option>)}
            </Select>
          </Field>
        ) : (
          <Field label={t('project.clientName')}><Input value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>
        )}
        {duplicate ? <p className="text-amber-700">{t('A client with this name already exists. Consider selecting from existing clients.')}</p> : null}
        {!project && clientName && !duplicate ? (
          <details>
            <summary>{t('New Client Details (Optional)')}</summary>
            <div className="mt-2 flex flex-col gap-3">
              <Field label={t('client.email')}><Input value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label={t('client.phone')}><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              <Field label={t('client.address')}><Input value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
              <Field label={t('client.notes')}><Textarea value={clientNotes} onChange={(e) => setClientNotes(e.target.value)} /></Field>
            </div>
          </details>
        ) : null}
        <Field label={t('project.budget')}><Input inputMode="decimal" value={budget} onChange={(e) => setBudget(positiveDecimalInput(e.target.value))} /></Field>
        {project && budgetValue < spent ? <p className="text-amber-700">{t('New budget is less than current expenses ({{a1}})', { a1: presentMoney(store.money(spent)) })}</p> : null}
        <Toggle checked={hasEnd} onChange={setHasEnd} label={t('End Date')} />
        {hasEnd ? <Field label={t('End Date')}><DateField value={endDate} onChange={setEndDate} /></Field> : null}
        <Toggle checked={isActive} onChange={setIsActive} label={t('Active Project')} />
        <Field label={t('client.notes')}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </div>
    </Sheet>
  )

  async function save() {
    if (!valid) return
    try {
      if (!project) {
        await ensureClientByName(store.user!.uid, clientName.trim(), store.data, {
          email: email || null, phone: phone || null, address: address || null, notes: clientNotes || null,
        })
      }
      await saveProject(store.user!.uid, {
        id: project?.id ?? newId(),
        name: name.trim(),
        clientName: clientName.trim(),
        budget: budgetValue,
        createdDate: project?.createdDate ?? Date.now(),
        endDate: hasEnd ? fromDateInput(endDate) : null,
        isActive,
        notes,
        lastModified: Date.now(),
      })
      if (!project) feedback.showSuccess(t('web.projectCreated'))
      else feedback.showSuccess(t('web.saved'))
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}

function ExportSheet({ project, onClose }: { project: Project; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const [includeExpenses, setIncludeExpenses] = useState(true)
  const [includeInvoices, setIncludeInvoices] = useState(true)
  const text = generateProjectExportText({
    project,
    expenses: store.data.expenses,
    invoices: store.data.invoices,
    includeExpenses,
    includeInvoices,
    formatMoney: (amount) => presentMoney(store.money(amount)),
    formatDate: (ms) => new Date(ms).toLocaleDateString(store.locale),
    formatDateTime: (ms) => new Date(ms).toLocaleString(store.locale),
  })
  return (
    <Sheet title={t('Export Project')} variant="form" onClose={onClose} actions={<SaveButton label={t('Share')} onClick={() => void share()} />}>
      <Toggle checked={includeExpenses} onChange={setIncludeExpenses} label={t('Include Expenses')} />
      <Toggle checked={includeInvoices} onChange={setIncludeInvoices} label={t('Include Invoices')} />
      <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-[rgba(15,23,42,0.06)] bg-canvas p-3 text-sm">{text}</pre>
    </Sheet>
  )
  async function share() {
    if (navigator.share) await navigator.share({ text, title: project.name })
    else {
      await navigator.clipboard.writeText(text)
      feedback.showSuccess(t('web.copied'))
      onClose()
    }
  }
}
