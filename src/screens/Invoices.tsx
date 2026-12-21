import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { Confirm, EmptyState, Field, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { invoiceStatus } from '../domain/calc'
import { deleteInvoiceDoc, ensureClientByName, saveInvoice } from '../data/repo'
import type { Invoice, InvoiceFilter } from '../domain/types'

export function InvoicesScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<InvoiceFilter>('all')
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Invoice | null>(null)

  const invoices = useMemo(() => store.data.invoices.filter((invoice) => {
    if (query && !invoice.clientName.toLowerCase().includes(query.toLowerCase())) return false
    const status = invoiceStatus(invoice)
    if (filter === 'paid') return status === 'paid'
    if (filter === 'unpaid') return status !== 'paid'
    if (filter === 'overdue') return status === 'overdue'
    return true
  }).sort((a, b) => b.createdDate - a.createdDate), [store.data.invoices, query, filter])

  if (route?.startsWith('invoice:')) {
    const invoice = store.data.invoices.find((item) => item.id === route.slice(8))
    if (invoice) return <InvoiceDetail invoice={invoice} />
  }

  return (
    <div>
      <div className="topbar">
        <h1>{t('invoice.title')}</h1>
        <button className="icon-btn" onClick={() => setCreating(true)}>+</button>
      </div>
      <div className="content">
        <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('invoice.clientName')} />
        <div className="segment" style={{ margin: '12px 0' }}>
          {(['all', 'paid', 'unpaid', 'overdue'] as InvoiceFilter[]).map((item) => (
            <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item === 'all' ? t('All') : t(`invoice.status.${item === 'unpaid' ? 'unpaid' : item}`)}</button>
          ))}
        </div>
        {!store.data.invoices.length ? <EmptyState title={t('invoice.empty')} action={t('invoice.add')} onAction={() => setCreating(true)} /> : null}
        {invoices.map((invoice) => {
          const status = invoiceStatus(invoice)
          return (
            <button key={invoice.id} className="list-row" onClick={() => store.push(`invoice:${invoice.id}`)}>
              <div><strong>{invoice.clientName}</strong><div className="muted">{t('Due {{a1}}', { a1: new Date(invoice.dueDate).toLocaleDateString(store.locale) })}</div></div>
              <div>
                <div>{store.money(invoice.amount)}</div>
                <span className={`pill ${status === 'paid' ? 'green' : status === 'overdue' ? 'red' : 'orange'}`}>{t(`invoice.status.${status}`)}</span>
                <button className="danger-btn" onClick={(event) => { event.stopPropagation(); setDeleting(invoice) }}>{t('action.delete')}</button>
              </div>
            </button>
          )
        })}
      </div>
      {creating ? <InvoiceForm onClose={() => setCreating(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this invoice?')} onCancel={() => setDeleting(null)} onConfirm={() => { void deleteInvoiceDoc(store.user!.uid, deleting.id); setDeleting(null) }} /> : null}
    </div>
  )
}

function InvoiceDetail({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const project = store.data.projects.find((item) => item.id === invoice.projectId)
  const status = invoiceStatus(invoice)
  return (
    <div>
      <div className="topbar">
        <button className="text-btn" onClick={store.pop}>{t('action.done')}</button>
        <h1>{t('invoice.details')}</h1>
        <button className="text-btn" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className="content">
        <div className="card stack">
          <div style={{ fontSize: 28 }}>{store.money(invoice.amount)}</div>
          <div>{invoice.clientName}</div>
          <span className={`pill ${status === 'paid' ? 'green' : status === 'overdue' ? 'red' : 'orange'}`}>{t(`invoice.status.${status}`)}</span>
          <div>{t('invoice.dueDate')}: {new Date(invoice.dueDate).toLocaleDateString(store.locale)}</div>
          <div>{project?.name ?? t('invoice.none')}</div>
          <button className="text-btn" onClick={() => void saveInvoice(store.user!.uid, { ...invoice, isPaid: !invoice.isPaid })}>{invoice.isPaid ? t('invoice.status.unpaid') : t('invoice.status.paid')}</button>
        </div>
      </div>
      {editing ? <InvoiceForm invoice={invoice} onClose={() => setEditing(false)} /> : null}
    </div>
  )
}

export function InvoiceForm({ invoice, projectId: lockedProjectId, onClose }: { invoice?: Invoice; projectId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [amount, setAmount] = useState(invoice ? String(invoice.amount) : '')
  const [clientName, setClientName] = useState(invoice?.clientName ?? '')
  const [useExisting, setUseExisting] = useState(false)
  const [dueDate, setDueDate] = useState(toDateInput(invoice?.dueDate ?? addDays(Date.now(), 30)))
  const [isPaid, setIsPaid] = useState(invoice?.isPaid ?? false)
  const [projectId, setProjectId] = useState(invoice?.projectId ?? lockedProjectId ?? '')
  const valid = clientName.trim() && Number(amount.replace(',', '.')) > 0
  return (
    <Sheet title={invoice ? t('invoice.editTitle') : t('invoice.newTitle')} onClose={onClose} actions={<button className="text-btn" disabled={!valid} onClick={() => void save()}>{t('action.save')}</button>}>
      <div className="stack">
        {!invoice && store.data.clients.length ? (
          <div className="segment">
            <button className={!useExisting ? 'active' : ''} onClick={() => setUseExisting(false)}>{t('Enter Name')}</button>
            <button className={useExisting ? 'active' : ''} onClick={() => setUseExisting(true)}>{t('Select Existing')}</button>
          </div>
        ) : null}
        {useExisting && !invoice ? (
          <select value={clientName} onChange={(e) => setClientName(e.target.value)}>
            <option value="">Select a client</option>
            {store.data.clients.map((client) => <option key={client.id}>{client.name}</option>)}
          </select>
        ) : <Field label={t('invoice.clientName')}><input className="field" value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>}
        <input className="field" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={t('invoice.amount')} />
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <label><input type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} /> {t('Paid')}</label>
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">{t('invoice.none')}</option>
          {store.data.projects.filter((item) => item.isActive || item.id === projectId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
    </Sheet>
  )
  async function save() {
    try {
      if (!invoice) await ensureClientByName(store.user!.uid, clientName.trim(), store.data)
      await saveInvoice(store.user!.uid, {
        id: invoice?.id ?? newId(),
        amount: Number(amount.replace(',', '.')),
        dueDate: fromDateInput(dueDate),
        isPaid,
        clientName: clientName.trim(),
        createdDate: invoice?.createdDate ?? Date.now(),
        projectId: projectId || null,
        lastModified: Date.now(),
      })
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}
