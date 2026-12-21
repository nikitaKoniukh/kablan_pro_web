import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { Confirm, EmptyState, Field, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { balance, budgetBarColor, budgetUtilization, categoryTotals, remainingBudgetDisplay, totalExpenses, totalIncome } from '../domain/calc'
import { canCreateProject } from '../domain/freeTier'
import { generateProjectExportText } from '../domain/projectExport'
import { deleteProjectCascade, ensureClientByName, saveProject } from '../data/repo'
import { ExpenseForm } from './Expenses'
import { InvoiceForm } from './Invoices'
import type { Project } from '../domain/types'
import { CATEGORY_COLORS, categoryLabelKey } from '../domain/enums'

export function ProjectsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [limit, setLimit] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)

  const projects = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...store.data.projects]
      .filter((project) => !q || project.name.toLowerCase().includes(q) || project.clientName.toLowerCase().includes(q))
      .sort((a, b) => b.createdDate - a.createdDate)
  }, [store.data.projects, query])

  if (route?.startsWith('project:')) {
    const project = store.data.projects.find((item) => item.id === route.slice(8))
    if (project) return <ProjectDetail project={project} />
  }

  return (
    <div>
      <div className="topbar">
        <h1>{t('project.title')}</h1>
        <button className="icon-btn" onClick={() => canCreateProject(store.data.projects.length) ? setCreating(true) : setLimit(true)}>+</button>
      </div>
      <div className="content">
        <input className="search" placeholder={t('Search by name or client')} value={query} onChange={(e) => setQuery(e.target.value)} />
        {!store.data.projects.length ? (
          <EmptyState title={t('project.empty')} action={t('project.add')} onAction={() => setCreating(true)} />
        ) : !projects.length ? (
          <EmptyState title={t('project.empty')} />
        ) : (
          <div className={store.wide ? 'project-grid' : 'list'} style={{ marginTop: 12 }}>
            {projects.map((project) => {
              const expenses = totalExpenses(project.id, store.data.expenses)
              const income = totalIncome(project.id, store.data.invoices)
              const net = balance(project.id, store.data.expenses, store.data.invoices)
              return (
                <button key={project.id} className="list-row" onClick={() => store.push(`project:${project.id}`)}>
                  <div>
                    <div className="row"><strong>{project.name}</strong><span className={`pill ${project.isActive ? 'green' : 'muted'}`}>{project.isActive ? t('project.active') : t('Inactive')}</span></div>
                    <div className="muted">{project.clientName}</div>
                    {store.wide && project.budget > 0 ? (
                      <div className="progress" style={{ marginTop: 8 }}><span style={{ width: `${Math.min(100, budgetUtilization(project, store.data.expenses))}%`, background: budgetBarColor(budgetUtilization(project, store.data.expenses)) }} /></div>
                    ) : null}
                  </div>
                  <div>
                    <div className="red">↓ {store.money(expenses)}</div>
                    <div className="green">↑ {store.money(income)}</div>
                    <div className={net >= 0 ? 'green' : 'red'}>{store.money(net)}</div>
                    <button className="danger-btn" onClick={(event) => { event.stopPropagation(); setDeleting(project) }}>{t('action.delete')}</button>
                  </div>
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
      {deleting ? (
        <Confirm
          message={t('web.deleteProjectConfirm')}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            void deleteProjectCascade(store.user!.uid, deleting.id, store.data).catch((error: Error) => store.setError(error.message))
            setDeleting(null)
          }}
        />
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
    <div>
      <div className="topbar">
        <button className="text-btn" onClick={store.pop}>{t('action.done')}</button>
        <h1>{project.name}</h1>
        <button className="text-btn" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className={`content ${store.wide ? 'detail-split' : ''}`}>
        <div>
          <div className="card">
            <div className="muted">{t('Net Balance')}</div>
            <div style={{ fontSize: 32 }} className={income - spent >= 0 ? 'green' : 'red'}>{store.money(income - spent)}</div>
            <div className="row"><span className="green">{store.money(income)}</span><span className="red">{store.money(spent)}</span></div>
            <div className={spent > project.budget ? 'red' : ''}>{t('Remaining')}: {store.money(remainingBudgetDisplay(project, store.data.expenses))}</div>
          </div>
          <div className="card stack">
            <div>{project.name}</div>
            {client ? <button className="text-btn" onClick={() => store.openRoute('clients', `client:${client.id}`)}>{project.clientName}</button> : <div>{project.clientName}</div>}
            <div>{t('Budget')}: {store.money(project.budget)}</div>
            <div>{project.isActive ? t('project.active') : t('Inactive')}</div>
            <div className="muted">{new Date(project.createdDate).toLocaleDateString(store.locale)}</div>
            {project.endDate ? <div>{t('End Date')}: {new Date(project.endDate).toLocaleDateString(store.locale)}</div> : null}
            {project.notes ? <div>{project.notes}</div> : null}
          </div>
          {project.budget > 0 ? (
            <div className="card">
              <div>{t('Budget Utilization')}</div>
              <div className="progress"><span style={{ width: `${Math.min(100, util)}%`, background: budgetBarColor(util) }} /></div>
              <div>{t('{{a1}}% of budget', { a1: util.toFixed(1) })}</div>
            </div>
          ) : null}
          {categories.length ? (
            <div className="card">
              <strong>{t('analytics.expensesByCategory')}</strong>
              {categories.map((item) => (
                <div key={item.category} className="stack" style={{ marginTop: 8 }}>
                  <div className="row">
                    <span>{t(categoryLabelKey(item.category))}</span>
                    <span>{store.money(item.amount)} ({Math.round((item.amount / categoryTotal) * 100)}%)</span>
                  </div>
                  <div className="bar"><span style={{ width: `${categoryTotal ? (item.amount / categoryTotal) * 100 : 0}%`, background: item.color }} /></div>
                </div>
              ))}
            </div>
          ) : null}
          <button className="text-btn" onClick={() => setExporting(true)}>{t('Export Project')}</button>
        </div>
        <div>
          <div className="card">
            <div className="row">
              <strong>{t('expense.title')}</strong>
              <span className="red">{store.money(spent)}</span>
              <button className="icon-btn" onClick={() => setAddingExpense(true)}>+</button>
            </div>
            {!expenses.length ? <button className="text-btn" onClick={() => setAddingExpense(true)}>{t('Add First Expense')}</button> : null}
            {expenses.map((expense) => (
              <button key={expense.id} className="list-row" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
                <span style={{ color: CATEGORY_COLORS[expense.category] }}>{t(categoryLabelKey(expense.category))}</span>
                <span>{expense.descriptionText}</span>
                <span>{store.money(expense.amount)}</span>
              </button>
            ))}
          </div>
          <div className="card">
            <div className="row">
              <strong>{t('invoice.title')}</strong>
              <span className="green">{store.money(income)}</span>
              <button className="icon-btn" onClick={() => setAddingInvoice(true)}>+</button>
            </div>
            {!invoices.length ? <button className="text-btn" onClick={() => setAddingInvoice(true)}>{t('Add First Invoice')}</button> : null}
            <div className="muted">{t('{{a1}}/{{a2}} paid', { a1: paidCount, a2: invoices.length })}</div>
            {invoices.map((invoice) => (
              <button key={invoice.id} className="list-row" onClick={() => store.openRoute('invoices', `invoice:${invoice.id}`)}>
                <span>{invoice.clientName}</span>
                <span>{store.money(invoice.amount)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {editing ? <ProjectForm project={project} onClose={() => setEditing(false)} /> : null}
      {addingExpense ? <ExpenseForm projectId={project.id} onClose={() => setAddingExpense(false)} /> : null}
      {addingInvoice ? <InvoiceForm projectId={project.id} onClose={() => setAddingInvoice(false)} /> : null}
      {exporting ? <ExportSheet project={project} onClose={() => setExporting(false)} /> : null}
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
    <Sheet title={project ? t('Edit Project') : t('project.newTitle')} onClose={onClose} actions={<button className="text-btn" disabled={!valid} onClick={() => void save()}>{t('action.save')}</button>}>
      <div className="stack">
        <Field label={t('project.name')}><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        {!project && store.data.clients.length ? (
          <div className="segment">
            <button className={!useExisting ? 'active' : ''} onClick={() => setUseExisting(false)}>{t('Enter Name')}</button>
            <button className={useExisting ? 'active' : ''} onClick={() => setUseExisting(true)}>{t('Select Existing')}</button>
          </div>
        ) : null}
        {useExisting && !project ? (
          <select value={clientName} onChange={(e) => setClientName(e.target.value)}>
            <option value="">Select a client</option>
            {store.data.clients.map((client) => <option key={client.id} value={client.name}>{client.name}</option>)}
          </select>
        ) : (
          <Field label={t('project.clientName')}><input className="field" value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>
        )}
        {duplicate ? <p className="orange">{t('A client with this name already exists. Consider selecting from existing clients.')}</p> : null}
        {!project && clientName && !duplicate ? (
          <details>
            <summary>{t('New Client Details (Optional)')}</summary>
            <input className="field" placeholder={t('client.email')} value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="field" placeholder={t('client.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} />
            <input className="field" placeholder={t('client.address')} value={address} onChange={(e) => setAddress(e.target.value)} />
            <textarea value={clientNotes} onChange={(e) => setClientNotes(e.target.value)} />
          </details>
        ) : null}
        <Field label={t('project.budget')}><input className="field" value={budget} onChange={(e) => setBudget(e.target.value)} /></Field>
        {project && budgetValue < spent ? <p className="orange">{t('New budget is less than current expenses ({{a1}})', { a1: store.money(spent) })}</p> : null}
        <label><input type="checkbox" checked={hasEnd} onChange={(e) => setHasEnd(e.target.checked)} /> {t('End Date')}</label>
        {hasEnd ? <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /> : null}
        <label><input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> {t('Active Project')}</label>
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
    <Sheet title={t('Export Project')} onClose={onClose} actions={<button className="text-btn" onClick={() => void share()}>{t('Share')}</button>}>
      <label><input type="checkbox" checked={includeExpenses} onChange={(e) => setIncludeExpenses(e.target.checked)} /> {t('Include Expenses')}</label>
      <label><input type="checkbox" checked={includeInvoices} onChange={(e) => setIncludeInvoices(e.target.checked)} /> {t('Include Invoices')}</label>
      <pre className="card" style={{ whiteSpace: 'pre-wrap' }}>{text}</pre>
    </Sheet>
  )
  async function share() {
    if (navigator.share) await navigator.share({ text, title: project.name })
    else await navigator.clipboard.writeText(text)
  }
}
