import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, DateField, EmptyState, Field, PageHeader, SaveButton, SearchBox, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { balance, budgetUtilization, categoryTotals, invoiceStatus, remainingBudgetDisplay, totalExpenses, totalIncome } from '../domain/calc'
import { canCreateProject } from '../domain/freeTier'
import { generateProjectExportText } from '../domain/projectExport'
import { deleteProjectCascade, ensureClientByName, saveProject } from '../data/repo'
import { ExpenseForm } from './Expenses'
import { InvoiceForm } from './Invoices'
import type { Project } from '../domain/types'
import { categoryLabelKey } from '../domain/enums'
import { ChevronIcon, PlusIcon } from '../ui/icons'
import { Initials, ProjectCover, ReceiptThumb, utilColor } from '../ui/visuals'

export function ProjectsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [limit, setLimit] = useState(false)

  const projects = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...store.data.projects]
      .filter((project) => !q || project.name.toLowerCase().includes(q) || project.clientName.toLowerCase().includes(q))
      .sort((a, b) => b.createdDate - a.createdDate)
  }, [store.data.projects, query])

  const kpis = useMemo(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime()
    const totalBalance = store.data.projects.reduce((sum, project) => sum + balance(project.id, store.data.expenses, store.data.invoices), 0)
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

  return (
    <div className="screen">
      <PageHeader kicker={t('dashboard.title')} title={t('project.title')} />
      <div className="content">
        <div className="toolbar">
          <SearchBox value={query} onChange={setQuery} placeholder={t('Search by name or client')} />
          <AddButton label={t('project.add')} onClick={openCreate} />
        </div>
        <div className="kpi-row">
          <div className="kpi-card"><div className="label">{t('dashboard.totalBalance')}</div><div className={`value money ${kpis.totalBalance >= 0 ? 'green' : 'red'}`}>{store.money(kpis.totalBalance)}</div></div>
          <div className="kpi-card"><div className="label">{t('web.monthExpenses')}</div><div className="value money red">{store.money(kpis.monthExpenses)}</div></div>
          <div className="kpi-card"><div className="label">{t('invoice.status.overdue')}</div><div className="value money orange">{store.money(kpis.overdue)}</div></div>
          <div className="kpi-card"><div className="label">{t('labor.activeProjects')}</div><div className="value">{kpis.active}</div></div>
        </div>
        {!store.data.projects.length ? (
          <EmptyState title={t('project.empty')} action={t('project.add')} onAction={openCreate} />
        ) : !projects.length ? (
          <EmptyState title={t('project.empty')} />
        ) : store.wide ? (
          <div className="table-card">
            <table className="data">
              <thead>
                <tr>
                  <th>{t('project.title')}</th>
                  <th>{t('project.clientName')}</th>
                  <th>{t('Spent')}</th>
                  <th>{t('analytics.income')}</th>
                  <th>{t('project.balance')}</th>
                  <th>{t('Budget Utilization')}</th>
                  <th>{t('Status')}</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => {
                  const expenses = totalExpenses(project.id, store.data.expenses)
                  const income = totalIncome(project.id, store.data.invoices)
                  const net = balance(project.id, store.data.expenses, store.data.invoices)
                  const util = budgetUtilization(project, store.data.expenses)
                  return (
                    <tr key={project.id} onClick={() => store.push(`project:${project.id}`)}>
                      <td>
                        <div className="project-cell">
                          <ProjectCover id={project.id} title={project.name} />
                          <div className="project-copy">
                            <strong>{project.name}</strong>
                            <div className="muted money">{store.money(project.budget)}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="client-cell">
                          <Initials name={project.clientName} />
                          <span>{project.clientName}</span>
                        </div>
                      </td>
                      <td className="money red">{store.money(expenses)}</td>
                      <td className="money green">{store.money(income)}</td>
                      <td className={`money ${net >= 0 ? 'green' : 'red'}`}>{store.money(net)}</td>
                      <td>
                        {project.budget > 0 ? (
                          <div className="util">
                            <div className="progress"><span style={{ width: `${Math.min(100, util)}%`, background: utilColor(util) }} /></div>
                            <span>{Math.round(util)}%</span>
                          </div>
                        ) : <span className="muted">—</span>}
                      </td>
                      <td><span className={`pill ${project.isActive ? '' : 'pill-idle'}`}>{project.isActive ? t('project.active') : t('Inactive')}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="list">
            {projects.map((project) => {
              const expenses = totalExpenses(project.id, store.data.expenses)
              const income = totalIncome(project.id, store.data.invoices)
              const net = balance(project.id, store.data.expenses, store.data.invoices)
              const util = budgetUtilization(project, store.data.expenses)
              return (
                <button key={project.id} className="project-card" type="button" onClick={() => store.push(`project:${project.id}`)}>
                  <div className="project-card-head">
                    <ProjectCover id={project.id} title={project.name} />
                    <div>
                      <strong>{project.name}</strong>
                      <div className="client-cell muted"><Initials name={project.clientName} /> {project.clientName}</div>
                    </div>
                  </div>
                  <div className="amounts">
                    <span className="money red">{store.money(expenses)}</span>
                    <span className="money green">{store.money(income)}</span>
                    <span className={`money ${net >= 0 ? 'green' : 'red'}`}>{store.money(net)}</span>
                  </div>
                  {project.budget > 0 ? <div className="progress"><span style={{ width: `${Math.min(100, util)}%`, background: utilColor(util) }} /></div> : null}
                  <span className={`pill ${project.isActive ? '' : 'pill-idle'}`}>{project.isActive ? t('project.active') : t('Inactive')}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
      {creating ? <ProjectForm onClose={() => setCreating(false)} /> : null}
      {limit ? (
        <Sheet title={t('subscription.upgradeTitle')} onClose={() => setLimit(false)}>
          <p>{t('subscription.projectLimitReached')}</p>
          <p className="muted">{t('web.freePlanNote')}</p>
        </Sheet>
      ) : null}
    </div>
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
    <div className="screen">
      <div className="topbar">
        <button className="text-btn back-btn" type="button" onClick={store.pop}><ChevronIcon className="chevron-prev" />{t('action.done')}</button>
        <h1>{project.name}</h1>
        <button className="text-btn" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className={`content ${store.wide ? 'detail-split' : ''}`}>
        <div>
          <div className="card">
            <div className="project-cell" style={{ marginBottom: 12 }}>
              <ProjectCover id={project.id} title={project.name} />
              <div>
                <strong>{project.name}</strong>
                <div className="client-cell muted"><Initials name={project.clientName} /> {project.clientName}</div>
              </div>
            </div>
            <div className="muted">{t('Net Balance')}</div>
            <div className={`money ${income - spent >= 0 ? 'green' : 'red'}`} style={{ fontSize: 32, fontWeight: 700 }}>{store.money(income - spent)}</div>
            <div className="row"><span className="money green">{store.money(income)}</span><span className="money red">{store.money(spent)}</span></div>
            <div className={spent > project.budget ? 'red' : ''}>{t('Remaining')}: <span className="money">{store.money(remainingBudgetDisplay(project, store.data.expenses))}</span></div>
          </div>
          <div className="card stack">
            {client ? <button className="text-btn" type="button" onClick={() => store.openRoute('clients', `client:${client.id}`)}>{project.clientName}</button> : <div>{project.clientName}</div>}
            <div>{t('Budget')}: <span className="money">{store.money(project.budget)}</span></div>
            <div>{project.isActive ? t('project.active') : t('Inactive')}</div>
            <div className="muted">{new Date(project.createdDate).toLocaleDateString(store.locale)}</div>
            {project.endDate ? <div>{t('End Date')}: {new Date(project.endDate).toLocaleDateString(store.locale)}</div> : null}
            {project.notes ? <div>{project.notes}</div> : null}
          </div>
          {project.budget > 0 ? (
            <div className="card">
              <div>{t('Budget Utilization')}</div>
              <div className="progress" style={{ margin: '8px 0' }}><span style={{ width: `${Math.min(100, util)}%`, background: utilColor(util) }} /></div>
              <div>{t('{{a1}}% of budget', { a1: util.toFixed(1) })}</div>
            </div>
          ) : null}
          {categories.length ? (
            <div className="card">
              <strong>{t('analytics.expensesByCategory')}</strong>
              {categories.map((item) => (
                <div key={item.category} className="stack" style={{ marginTop: 8 }}>
                  <div className="row">
                    <span className={`cat-${item.category.toLowerCase()}`}>{t(categoryLabelKey(item.category))}</span>
                    <span className="money">{store.money(item.amount)} ({Math.round((item.amount / categoryTotal) * 100)}%)</span>
                  </div>
                  <div className="bar"><span style={{ width: `${categoryTotal ? (item.amount / categoryTotal) * 100 : 0}%`, background: 'var(--accent)' }} /></div>
                </div>
              ))}
            </div>
          ) : null}
          <div className="row">
            <button className="ghost-btn" type="button" onClick={() => setExporting(true)}>{t('Export Project')}</button>
            <button className="danger-btn" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</button>
          </div>
        </div>
        <div>
          <div className="card">
            <div className="row">
              <strong>{t('expense.title')}</strong>
              <span className="money red">{store.money(spent)}</span>
              <button className="icon-btn" type="button" onClick={() => setAddingExpense(true)}><PlusIcon /></button>
            </div>
            {!expenses.length ? <button className="text-btn" type="button" onClick={() => setAddingExpense(true)}>{t('Add First Expense')}</button> : null}
            {expenses.map((expense) => (
              <button key={expense.id} className="expense-row" type="button" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
                <span className="expense-side">
                  <ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />
                  <span className={`cat-${expense.category.toLowerCase()}`}>{t(categoryLabelKey(expense.category))}</span>
                </span>
                <span className="expense-main">{expense.descriptionText}</span>
                <span className="money">{store.money(expense.amount)}</span>
              </button>
            ))}
          </div>
          <div className="card">
            <div className="row">
              <strong>{t('invoice.title')}</strong>
              <span className="money green">{store.money(income)}</span>
              <button className="icon-btn" type="button" onClick={() => setAddingInvoice(true)}><PlusIcon /></button>
            </div>
            {!invoices.length ? <button className="text-btn" type="button" onClick={() => setAddingInvoice(true)}>{t('Add First Invoice')}</button> : null}
            <div className="muted">{t('{{a1}}/{{a2}} paid', { a1: paidCount, a2: invoices.length })}</div>
            {invoices.map((invoice) => (
              <button key={invoice.id} className="list-row" type="button" onClick={() => store.openRoute('invoices', `invoice:${invoice.id}`)}>
                <span className="client-cell"><Initials name={invoice.clientName} />{invoice.clientName}</span>
                <span className="money">{store.money(invoice.amount)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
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
    </div>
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
      <div className="stack">
        <Field label={t('project.name')}><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {!project && store.data.clients.length ? (
          <div className="segment">
            <button type="button" className={!useExisting ? 'active' : ''} onClick={() => setUseExisting(false)}>{t('Enter Name')}</button>
            <button type="button" className={useExisting ? 'active' : ''} onClick={() => setUseExisting(true)}>{t('Select Existing')}</button>
          </div>
        ) : null}
        {useExisting && !project ? (
          <Field label={t('Select a client')}>
            <select value={clientName} onChange={(e) => setClientName(e.target.value)}>
              <option value="">{t('Select a client')}</option>
              {store.data.clients.map((client) => <option key={client.id} value={client.name}>{client.name}</option>)}
            </select>
          </Field>
        ) : (
          <Field label={t('project.clientName')}><input className="field" value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>
        )}
        {duplicate ? <p className="orange">{t('A client with this name already exists. Consider selecting from existing clients.')}</p> : null}
        {!project && clientName && !duplicate ? (
          <details>
            <summary>{t('New Client Details (Optional)')}</summary>
            <div className="stack" style={{ marginTop: 10 }}>
              <Field label={t('client.email')}><input className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              <Field label={t('client.phone')}><input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              <Field label={t('client.address')}><input className="field" value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
              <Field label={t('client.notes')}><textarea value={clientNotes} onChange={(e) => setClientNotes(e.target.value)} /></Field>
            </div>
          </details>
        ) : null}
        <Field label={t('project.budget')}><input className="field" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} /></Field>
        {project && budgetValue < spent ? <p className="orange">{t('New budget is less than current expenses ({{a1}})', { a1: store.money(spent) })}</p> : null}
        <label className="check"><input type="checkbox" checked={hasEnd} onChange={(e) => setHasEnd(e.target.checked)} /> {t('End Date')}</label>
        {hasEnd ? <Field label={t('End Date')}><DateField value={endDate} onChange={setEndDate} /></Field> : null}
        <label className="check"><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> {t('Active Project')}</label>
        <Field label={t('client.notes')}><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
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
      <label className="check"><input type="checkbox" checked={includeExpenses} onChange={(e) => setIncludeExpenses(e.target.checked)} /> {t('Include Expenses')}</label>
      <label className="check"><input type="checkbox" checked={includeInvoices} onChange={(e) => setIncludeInvoices(e.target.checked)} /> {t('Include Invoices')}</label>
      <pre className="card" style={{ whiteSpace: 'pre-wrap' }}>{text}</pre>
    </Sheet>
  )
  async function share() {
    if (navigator.share) await navigator.share({ text, title: project.name })
    else await navigator.clipboard.writeText(text)
  }
}
