import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, DateField, EmptyState, Field, PageHeader, SaveButton, SearchBox, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { invoiceStatus } from '../domain/calc'
import { deleteInvoiceDoc, ensureClientByName, saveInvoice } from '../data/repo'
import type { Invoice, InvoiceFilter } from '../domain/types'
import { ChevronIcon } from '../ui/icons'
import { Initials } from '../ui/visuals'

export function InvoicesScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<InvoiceFilter>('all')
  const [creating, setCreating] = useState(false)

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
    <div className="screen">
      <PageHeader title={t('invoice.title')} />
      <div className="content">
        <div className="toolbar">
          <SearchBox value={query} onChange={setQuery} placeholder={t('Search invoices')} />
          <AddButton label={t('invoice.add')} onClick={() => setCreating(true)} />
        </div>
        <div className="chips">
          {(['all', 'paid', 'unpaid', 'overdue'] as InvoiceFilter[]).map((item) => (
            <button key={item} type="button" className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item === 'all' ? t('All') : t(`invoice.status.${item === 'unpaid' ? 'unpaid' : item}`)}</button>
          ))}
        </div>
        {!store.data.invoices.length ? <EmptyState title={t('invoice.empty')} action={t('invoice.add')} onAction={() => setCreating(true)} /> : null}
        {store.data.invoices.length > 0 && !invoices.length ? <EmptyState title={t('No matching invoices')} /> : null}
        <div className="list">
          {invoices.map((invoice) => {
            const status = invoiceStatus(invoice)
            return (
              <button key={invoice.id} className="list-row" type="button" onClick={() => store.push(`invoice:${invoice.id}`)}>
                <div className="client-cell">
                  <Initials name={invoice.clientName} />
                  <div>
                    <strong>{invoice.clientName}</strong>
                    <div className="muted">{t('Due {{a1}}', { a1: new Date(invoice.dueDate).toLocaleDateString(store.locale) })}</div>
                  </div>
                </div>
                <div>
                  <div className="money">{store.money(invoice.amount)}</div>
                  <span className={`pill ${status === 'paid' ? 'pill-paid' : status === 'overdue' ? 'pill-overdue' : 'pill-pending'}`}>{t(`invoice.status.${status}`)}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
      {creating ? <InvoiceForm onClose={() => setCreating(false)} /> : null}
    </div>
  )
}

function InvoiceDetail({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const project = store.data.projects.find((item) => item.id === invoice.projectId)
  const status = invoiceStatus(invoice)
  return (
    <div className="screen">
      <div className="topbar">
        <button className="text-btn back-btn" type="button" onClick={store.pop}><ChevronIcon className="chevron-prev" />{t('action.done')}</button>
        <h1>{t('invoice.details')}</h1>
        <button className="text-btn" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className="content">
        <div className="card stack">
          <div className="client-cell"><Initials name={invoice.clientName} /><strong>{invoice.clientName}</strong></div>
          <div className="money" style={{ fontSize: 28, fontWeight: 700 }}>{store.money(invoice.amount)}</div>
          <span className={`pill ${status === 'paid' ? 'pill-paid' : status === 'overdue' ? 'pill-overdue' : 'pill-pending'}`}>{t(`invoice.status.${status}`)}</span>
          <div>{t('invoice.dueDate')}: {new Date(invoice.dueDate).toLocaleDateString(store.locale)}</div>
          <div>{project?.name ?? t('invoice.none')}</div>
          <button className="ghost-btn" type="button" onClick={() => void saveInvoice(store.user!.uid, { ...invoice, isPaid: !invoice.isPaid })}>{invoice.isPaid ? t('invoice.status.unpaid') : t('invoice.status.paid')}</button>
          <button className="danger-btn" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</button>
        </div>
      </div>
      {editing ? <InvoiceForm invoice={invoice} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this invoice?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteInvoiceDoc(store.user!.uid, invoice.id); store.pop() }} /> : null}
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
    <Sheet title={invoice ? t('invoice.editTitle') : t('invoice.newTitle')} onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!valid} onClick={() => void save()} />}>
      <div className="stack">
        {!invoice && store.data.clients.length ? (
          <div className="segment">
            <button type="button" className={!useExisting ? 'active' : ''} onClick={() => setUseExisting(false)}>{t('Enter Name')}</button>
            <button type="button" className={useExisting ? 'active' : ''} onClick={() => setUseExisting(true)}>{t('Select Existing')}</button>
          </div>
        ) : null}
        {useExisting && !invoice ? (
          <Field label={t('Select a client')}>
            <select value={clientName} onChange={(e) => setClientName(e.target.value)}>
              <option value="">{t('Select a client')}</option>
              {store.data.clients.map((client) => <option key={client.id} value={client.name}>{client.name}</option>)}
            </select>
          </Field>
        ) : <Field label={t('invoice.clientName')}><input className="field" value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>}
        <Field label={t('invoice.amount')}><input className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label={t('invoice.dueDate')}><DateField value={dueDate} onChange={setDueDate} /></Field>
        <label className="check"><input type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} /> {t('Paid')}</label>
        <Field label={t('invoice.projectOptional')}>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">{t('invoice.none')}</option>
            {store.data.projects.filter((item) => item.isActive || item.id === projectId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </Field>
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
