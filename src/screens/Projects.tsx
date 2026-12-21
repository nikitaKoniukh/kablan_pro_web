import { Plus, ScanLine, Wallet } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, BackBar, Confirm, Content, DateField, EmptyState, Field, PageHeader, SaveButton, Screen, SearchBox, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { balance, budgetUtilization, categoryTotals, invoiceStatus, remainingBudgetDisplay, totalExpenses, totalIncome } from '../domain/calc'
import { buildAnalytics } from '../domain/analytics'
import { canCreateProject } from '../domain/freeTier'
import { generateProjectExportText } from '../domain/projectExport'
import { deleteProjectCascade, ensureClientByName, saveProject } from '../data/repo'
import { ExpenseForm, ScanFlow } from './Expenses'
import { InvoiceForm } from './Invoices'
import type { Project } from '../domain/types'
import { categoryLabelKey } from '../domain/enums'
import { IncomeExpenseChart, Sparkline } from '../ui/charts'
import { Badge, Button, Card, Input, Money, ProgressBar, Select, Textarea } from '../ui/primitives'
import { Initials, ProjectCover, ReceiptThumb, statusTone, utilColor } from '../ui/visuals'

export function ProjectsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [addingExpense, setAddingExpense] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [limit, setLimit] = useState(false)

  const projects = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...store.data.projects]
      .filter((project) => !q || project.name.toLowerCase().includes(q) || project.clientName.toLowerCase().includes(q))
      .sort((a, b) => b.createdDate - a.createdDate)
  }, [store.data.projects, query])

  const stats = useMemo(() => buildAnalytics('1Y', store.data.projects, store.data.expenses, store.data.invoices), [store.data])
  const kpis = useMemo(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime()
    const totalBalance = store.data.projects.reduce((sum, project) => sum + balance(project.id, store.data.expenses, store.data.invoices), 0)
      + store.data.invoices.filter((invoice) => invoice.isPaid && !invoice.projectId).reduce((sum, invoice) => sum + invoice.amount, 0)
      - store.data.expenses.filter((expense) => !expense.projectId).reduce((sum, expense) => sum + expense.amount, 0)
    const monthExpenses = store.data.expenses.filter((expense) => expense.date >= monthStart && expense.date < monthEnd).reduce((sum, expense) => sum + expense.amount, 0)
    const overdue = store.data.invoices.filter((invoice) => invoiceStatus(invoice) === 'overdue').reduce((sum, invoice) => sum + invoice.amount, 0)
    const active = store.data.projects.filter((project) => project.isActive).length
    return { totalBalance, monthExpenses, overdue, active }
  }, [store.data])

  if (route?.startsWith('project:')) {
    const project = store.data.projects.find((item) => item.id === route.slice(8))
    if (project) return <ProjectDetail project={project} />
  }

  const openCreate = () => canCreateProject(store.data.projects.length) ? setCreating(true) : setLimit(true)
  const trend = stats.monthlyTrend
  const sparkBalance = trend.map((point) => point.income - point.expenses)
  const sparkExpenses = trend.map((point) => point.expenses)
  const sparkIncome = trend.map((point) => point.income)
  const sparkActive = trend.map((point) => Math.max(point.income, point.expenses, 1))
  const displayName = store.user?.displayName?.split(' ')[0] || store.user?.email || ''

  return (
    <Screen>
      {store.wide ? (
        <PageHeader kicker={displayName ? `${t('dashboard.title')} · ${displayName}` : t('dashboard.title')} title={t('dashboard.title')} />
      ) : null}
      <Content>
        {!store.wide ? (
          <div className="mb-4 overflow-hidden rounded-3xl bg-brand p-5 text-white shadow-lg">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm text-white/80">{t('dashboard.totalBalance')}</div>
                <Money className="mt-1 block text-3xl font-bold">{store.money(kpis.totalBalance)}</Money>
              </div>
              <Sparkline data={sparkBalance} color="#ffffff" />
            </div>
          </div>
        ) : (
          <div className="mb-4 grid grid-cols-4 gap-3">
            <KpiCard label={t('dashboard.totalBalance')} value={store.money(kpis.totalBalance)} spark={sparkBalance} color="#2563EB" />
            <KpiCard label={t('web.monthExpenses')} value={store.money(kpis.monthExpenses)} spark={sparkExpenses} color="#2563EB" />
            <KpiCard label={t('invoice.status.overdue')} value={store.money(kpis.overdue)} spark={sparkIncome} color="#10B981" />
            <KpiCard label={t('labor.activeProjects')} value={String(kpis.active)} spark={sparkActive} color="#2563EB" />
          </div>
        )}

        {!store.wide ? (
          <div className="mb-5">
            <div className="mb-2 text-sm font-semibold">{t('expense.title')}</div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-3 text-sm font-semibold" onClick={() => setAddingExpense(true)}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand"><Wallet className="h-4 w-4" /></span>
                {t('expense.add')}
              </button>
              <button type="button" className="flex items-center gap-2 rounded-2xl border border-line bg-white px-3 py-3 text-sm font-semibold" onClick={() => setScanning(true)}>
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-income-soft text-income"><ScanLine className="h-4 w-4" /></span>
                {t('scan.title')}
              </button>
            </div>
          </div>
        ) : null}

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
              <IncomeExpenseChart data={trend} incomeLabel={t('dashboard.income')} expenseLabel={t('dashboard.expenses')} formatMoney={store.money} />
            ) : (
              <p className="text-sm text-muted">{t('analytics.noTrendData')}</p>
            )}
          </Card>
        ) : null}

        <div className="mb-3 flex items-center justify-between gap-3">
          <strong>{store.wide ? t('labor.activeProjects') : t('project.title')}</strong>
          <div className="flex items-center gap-2">
            {store.wide ? <SearchBox value={query} onChange={setQuery} placeholder={t('Search by name or client')} /> : null}
            <AddButton label={t('project.add')} onClick={openCreate} />
          </div>
        </div>
        {!store.wide ? <div className="mb-3"><SearchBox value={query} onChange={setQuery} placeholder={t('Search by name or client')} /></div> : null}

        {!store.data.projects.length ? (
          <EmptyState title={t('project.empty')} action={t('project.add')} onAction={openCreate} />
        ) : !projects.length ? (
          <EmptyState title={t('project.empty')} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} onOpen={() => store.push(`project:${project.id}`)} />
            ))}
          </div>
        )}
      </Content>
      {creating ? <ProjectForm onClose={() => setCreating(false)} /> : null}
      {addingExpense ? <ExpenseForm onClose={() => setAddingExpense(false)} /> : null}
      {scanning ? <ScanFlow onClose={() => setScanning(false)} /> : null}
      {limit ? (
        <Sheet title={t('subscription.upgradeTitle')} onClose={() => setLimit(false)}>
          <p>{t('subscription.projectLimitReached')}</p>
          <p className="text-muted">{t('web.freePlanNote')}</p>
        </Sheet>
      ) : null}
    </Screen>
  )
}

function KpiCard({ label, value, spark, color }: { label: string; value: string; spark: number[]; color: string }) {
  return (
    <Card className="flex items-end justify-between gap-2">
      <div>
        <div className="text-[13px] text-muted">{label}</div>
        <Money className="mt-1 block text-[22px] font-bold tracking-tight">{value}</Money>
      </div>
      <Sparkline data={spark} color={color} />
    </Card>
  )
}

function ProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const spent = totalExpenses(project.id, store.data.expenses)
  const util = budgetUtilization(project, store.data.expenses)
  return (
    <button type="button" className="overflow-hidden rounded-2xl border border-line bg-white text-start shadow-[0_1px_2px_rgba(17,24,39,0.04)]" onClick={onOpen}>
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
              <span><Money>{store.money(spent)}</Money> <span className="text-muted">/ <Money>{store.money(project.budget)}</Money></span></span>
              <span className="font-semibold">{Math.round(util)}%</span>
            </div>
            <ProgressBar value={util} color={utilColor(util)} />
          </div>
        ) : null}
      </div>
    </button>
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
  const expenses = store.data.expenses.filter((item) => item.projectId === project.id).sort((a, b) => b.date - a.date)
  const invoices = store.data.invoices.filter((item) => item.projectId === project.id).sort((a, b) => b.createdDate - a.createdDate)
  const categories = categoryTotals(expenses)
  const categoryTotal = categories.reduce((sum, item) => sum + item.amount, 0)
  const spent = totalExpenses(project.id, store.data.expenses)
  const income = totalIncome(project.id, store.data.invoices)
  const util = budgetUtilization(project, store.data.expenses)
  const client = store.data.clients.find((item) => item.name === project.clientName)
  const paidCount = invoices.filter((item) => item.isPaid).length

  return (
    <Screen>
      <BackBar title={project.name} onBack={store.pop} action={<Button variant="ghost" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>} />
      <Content className={store.wide ? 'grid grid-cols-[minmax(280px,380px)_1fr] gap-4' : ''}>
        <div className="flex flex-col gap-3">
          <Card>
            <ProjectCover id={project.id} title={project.name} className="mb-3 h-40 w-full rounded-xl" />
            <div className="mb-3 flex items-center gap-2">
              <Initials name={project.clientName} />
              <div>
                <strong>{project.name}</strong>
                <div className="text-sm text-muted">{project.clientName}</div>
              </div>
            </div>
            <div className="text-sm text-muted">{t('Net Balance')}</div>
            <Money className={`block text-3xl font-bold ${income - spent >= 0 ? 'text-income' : 'text-expense'}`}>{store.money(income - spent)}</Money>
            <div className="mt-2 flex justify-between">
              <Money className="text-income">{store.money(income)}</Money>
              <Money className="text-expense">{store.money(spent)}</Money>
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
              <div>{t('{{a1}}% of budget', { a1: util.toFixed(1) })}</div>
            </Card>
          ) : null}
          {categories.length ? (
            <Card>
              <strong>{t('analytics.expensesByCategory')}</strong>
              {categories.map((item) => (
                <div key={item.category} className="mt-2 flex flex-col gap-1">
                  <div className="flex justify-between text-sm">
                    <span>{t(categoryLabelKey(item.category))}</span>
                    <Money>{store.money(item.amount)} ({Math.round((item.amount / categoryTotal) * 100)}%)</Money>
                  </div>
                  <ProgressBar value={categoryTotal ? (item.amount / categoryTotal) * 100 : 0} />
                </div>
              ))}
            </Card>
          ) : null}
          <div className="flex gap-2">
            <Button variant="secondary" type="button" onClick={() => setExporting(true)}>{t('Export Project')}</Button>
            <Button variant="danger" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</Button>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Card>
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong>{t('expense.title')}</strong>
              <Money className="text-expense">{store.money(spent)}</Money>
              <Button variant="icon" type="button" onClick={() => setAddingExpense(true)}><Plus className="h-4 w-4" /></Button>
            </div>
            {!expenses.length ? <button className="text-brand" type="button" onClick={() => setAddingExpense(true)}>{t('Add First Expense')}</button> : null}
            {expenses.map((expense) => (
              <button key={expense.id} className="flex w-full items-center gap-3 border-b border-line-soft py-3 text-start last:border-0" type="button" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
                <ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />
                <span className="min-w-0 flex-1 truncate">{expense.descriptionText}</span>
                <Money>{store.money(expense.amount)}</Money>
              </button>
            ))}
          </Card>
          <Card>
            <div className="mb-2 flex items-center justify-between gap-2">
              <strong>{t('invoice.title')}</strong>
              <Money className="text-income">{store.money(income)}</Money>
              <Button variant="icon" type="button" onClick={() => setAddingInvoice(true)}><Plus className="h-4 w-4" /></Button>
            </div>
            {!invoices.length ? <button className="text-brand" type="button" onClick={() => setAddingInvoice(true)}>{t('Add First Invoice')}</button> : null}
            <div className="text-sm text-muted">{t('{{a1}}/{{a2}} paid', { a1: paidCount, a2: invoices.length })}</div>
            {invoices.map((invoice) => (
              <button key={invoice.id} className="mt-2 flex w-full items-center justify-between rounded-xl border border-line px-3 py-3 text-start" type="button" onClick={() => store.openRoute('invoices', `invoice:${invoice.id}`)}>
                <span className="flex items-center gap-2"><Initials name={invoice.clientName} />{invoice.clientName}</span>
                <Money>{store.money(invoice.amount)}</Money>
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
  const budgetValue = Number(budget.replace(',', '.'))
  const valid = name.trim() && clientName.trim() && budgetValue > 0
  const duplicate = !project && store.data.clients.some((client) => client.name.toLowerCase() === clientName.trim().toLowerCase())
  const spent = project ? totalExpenses(project.id, store.data.expenses) : 0

  return (
    <Sheet title={project ? t('Edit Project') : t('project.newTitle')} onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!valid} onClick={() => void save()} />}>
      <div className="flex flex-col gap-3">
        <Field label={t('project.name')}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {!project && store.data.clients.length ? (
          <div className="flex rounded-full bg-line-soft p-1">
            <button type="button" className={`flex-1 rounded-full px-3 py-2 text-sm ${!useExisting ? 'bg-white font-semibold shadow-sm' : ''}`} onClick={() => setUseExisting(false)}>{t('Enter Name')}</button>
            <button type="button" className={`flex-1 rounded-full px-3 py-2 text-sm ${useExisting ? 'bg-white font-semibold shadow-sm' : ''}`} onClick={() => setUseExisting(true)}>{t('Select Existing')}</button>
          </div>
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
        <Field label={t('project.budget')}><Input inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} /></Field>
        {project && budgetValue < spent ? <p className="text-amber-700">{t('New budget is less than current expenses ({{a1}})', { a1: store.money(spent) })}</p> : null}
        <label className="flex items-center gap-2"><input type="checkbox" checked={hasEnd} onChange={(e) => setHasEnd(e.target.checked)} /> {t('End Date')}</label>
        {hasEnd ? <Field label={t('End Date')}><DateField value={endDate} onChange={setEndDate} /></Field> : null}
        <label className="flex items-center gap-2"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> {t('Active Project')}</label>
        <Field label={t('client.notes')}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </div>
    </Sheet>
  )

  async function save() {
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
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}

function ExportSheet({ project, onClose }: { project: Project; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [includeExpenses, setIncludeExpenses] = useState(true)
  const [includeInvoices, setIncludeInvoices] = useState(true)
  const text = generateProjectExportText({
    project,
    expenses: store.data.expenses,
    invoices: store.data.invoices,
    includeExpenses,
    includeInvoices,
    formatMoney: store.money,
    formatDate: (ms) => new Date(ms).toLocaleDateString(store.locale),
    formatDateTime: (ms) => new Date(ms).toLocaleString(store.locale),
  })
  return (
    <Sheet title={t('Export Project')} onClose={onClose} actions={<SaveButton label={t('Share')} onClick={() => void share()} />}>
      <label className="flex items-center gap-2"><input type="checkbox" checked={includeExpenses} onChange={(e) => setIncludeExpenses(e.target.checked)} /> {t('Include Expenses')}</label>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={includeInvoices} onChange={(e) => setIncludeInvoices(e.target.checked)} /> {t('Include Invoices')}</label>
      <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-line bg-canvas p-3 text-sm">{text}</pre>
    </Sheet>
  )
  async function share() {
    if (navigator.share) await navigator.share({ text, title: project.name })
    else await navigator.clipboard.writeText(text)
  }
}
