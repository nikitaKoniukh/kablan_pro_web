import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, BackBar, Confirm, Content, DateField, EmptyState, Field, PageHeader, SaveButton, Screen, SearchBox, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { invoiceStatus } from '../domain/calc'
import { deleteInvoiceDoc, ensureClientByName, saveInvoice } from '../data/repo'
import type { Invoice, InvoiceFilter } from '../domain/types'
import { Badge, Button, Card, Input, Money, Select } from '../ui/primitives'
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
    <Screen>
      <PageHeader title={t('invoice.title')} />
      <Content>
        <div className="mb-3 flex items-center gap-3">
          <SearchBox value={query} onChange={setQuery} placeholder={t('Search invoices')} />
          <AddButton label={t('invoice.add')} onClick={() => setCreating(true)} />
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          {(['all', 'paid', 'unpaid', 'overdue'] as InvoiceFilter[]).map((item) => (
            <button key={item} type="button" className={`rounded-full border px-3 py-1.5 text-sm ${filter === item ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`} onClick={() => setFilter(item)}>
              {item === 'all' ? t('All') : t(`invoice.status.${item === 'unpaid' ? 'unpaid' : item}`)}
            </button>
          ))}
        </div>
        {!store.data.invoices.length ? <EmptyState title={t('invoice.empty')} action={t('invoice.add')} onAction={() => setCreating(true)} /> : null}
        {store.data.invoices.length > 0 && !invoices.length ? <EmptyState title={t('No matching invoices')} /> : null}
        <div className="flex flex-col gap-2">
          {invoices.map((invoice) => {
            const status = invoiceStatus(invoice)
            return (
              <button key={invoice.id} className="flex w-full items-center justify-between rounded-2xl border border-line bg-white px-4 py-3 text-start" type="button" onClick={() => store.push(`invoice:${invoice.id}`)}>
                <div className="flex items-center gap-2">
                  <Initials name={invoice.clientName} />
                  <div>
                    <strong>{invoice.clientName}</strong>
                    <div className="text-sm text-muted">{t('Due {{a1}}', { a1: new Date(invoice.dueDate).toLocaleDateString(store.locale) })}</div>
                  </div>
                </div>
                <div className="text-end">
                  <Money className="block">{store.money(invoice.amount)}</Money>
                  <Badge tone={status === 'paid' ? 'income' : status === 'overdue' ? 'expense' : 'warning'}>{t(`invoice.status.${status}`)}</Badge>
                </div>
              </button>
            )
          })}
        </div>
      </Content>
      {creating ? <InvoiceForm onClose={() => setCreating(false)} /> : null}
    </Screen>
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
    <Screen>
      <BackBar title={t('invoice.details')} onBack={store.pop} action={<Button variant="ghost" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>} />
      <Content>
        <Card className="flex flex-col gap-3">
          <div className="flex items-center gap-2"><Initials name={invoice.clientName} /><strong>{invoice.clientName}</strong></div>
          <Money className="text-3xl font-bold">{store.money(invoice.amount)}</Money>
          <Badge tone={status === 'paid' ? 'income' : status === 'overdue' ? 'expense' : 'warning'}>{t(`invoice.status.${status}`)}</Badge>
          <div>{t('invoice.dueDate')}: {new Date(invoice.dueDate).toLocaleDateString(store.locale)}</div>
          <div>{project?.name ?? t('invoice.none')}</div>
          <Button variant="secondary" type="button" onClick={() => void saveInvoice(store.user!.uid, { ...invoice, isPaid: !invoice.isPaid })}>{invoice.isPaid ? t('invoice.status.unpaid') : t('invoice.status.paid')}</Button>
          <Button variant="danger" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</Button>
        </Card>
      </Content>
      {editing ? <InvoiceForm invoice={invoice} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this invoice?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteInvoiceDoc(store.user!.uid, invoice.id); store.pop() }} /> : null}
    </Screen>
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
      <div className="flex flex-col gap-3">
        {!invoice && store.data.clients.length ? (
          <div className="flex rounded-full bg-line-soft p-1">
            <button type="button" className={`flex-1 rounded-full px-3 py-2 text-sm ${!useExisting ? 'bg-white font-semibold shadow-sm' : ''}`} onClick={() => setUseExisting(false)}>{t('Enter Name')}</button>
            <button type="button" className={`flex-1 rounded-full px-3 py-2 text-sm ${useExisting ? 'bg-white font-semibold shadow-sm' : ''}`} onClick={() => setUseExisting(true)}>{t('Select Existing')}</button>
          </div>
        ) : null}
        {useExisting && !invoice ? (
          <Field label={t('Select a client')}>
            <Select value={clientName} onChange={(e) => setClientName(e.target.value)}>
              <option value="">{t('Select a client')}</option>
              {store.data.clients.map((client) => <option key={client.id} value={client.name}>{client.name}</option>)}
            </Select>
          </Field>
        ) : <Field label={t('invoice.clientName')}><Input value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>}
        <Field label={t('invoice.amount')}><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label={t('invoice.dueDate')}><DateField value={dueDate} onChange={setDueDate} /></Field>
        <label className="flex items-center gap-2"><input type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} /> {t('Paid')}</label>
        <Field label={t('invoice.projectOptional')}>
          <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">{t('invoice.none')}</option>
            {store.data.projects.filter((item) => item.isActive || item.id === projectId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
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
