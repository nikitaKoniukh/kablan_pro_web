import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, Content, DateField, EmptyState, Field, PageHeader, SaveButton, Screen, SearchBox, Sheet } from '../ui/components'
import { addDays, fromDateInput, newId, toDateInput } from '../domain/enums'
import { invoiceAmountInput, invoiceStatus, isZikui, parseCurrencyInput, positiveDecimalInput, signedInvoiceAmount } from '../domain/calc'
import { deleteInvoiceDoc, ensureClientByName, saveInvoice } from '../data/repo'
import type { Invoice, InvoiceFilter } from '../domain/types'
import { MoreHorizontal } from 'lucide-react'
import { Button, Input, Money, Select } from '../ui/primitives'
import { Initials, InvoiceBadges } from '../ui/visuals'
import { SegmentedControl, Toggle } from '../ui/controls'
import { SwipeRow } from '../ui/swipe'
import { useFeedback } from '../ui/feedback'

export function InvoicesScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<InvoiceFilter>('all')
  const [creating, setCreating] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Invoice | null>(null)
  const selected = selectedId ? store.data.invoices.find((item) => item.id === selectedId) ?? null : null

  useEffect(() => {
    if (feedback.createKind === 'invoice') {
      setCreating(true)
      feedback.consumeCreate()
    }
  }, [feedback.createKind])

  useEffect(() => {
    if (route?.startsWith('invoice:')) {
      setSelectedId(route.slice(8))
    }
  }, [route, store.data.invoices])

  const invoices = useMemo(() => store.data.invoices.filter((invoice) => {
    if (query && !invoice.clientName.toLowerCase().includes(query.toLowerCase())) return false
    const status = invoiceStatus(invoice)
    if (filter === 'paid') return status === 'paid'
    if (filter === 'unpaid') return status !== 'paid'
    if (filter === 'overdue') return status === 'overdue'
    return true
  }).sort((a, b) => b.createdDate - a.createdDate), [store.data.invoices, query, filter])

  const closeSelected = () => {
    setSelectedId(null)
    if (route?.startsWith('invoice:')) store.popToRoot()
  }

  return (
    <Screen>
      <PageHeader title={t('invoice.title')} />
      <Content>
        <div className="mb-3 flex items-center gap-3">
          <SearchBox value={query} onChange={setQuery} placeholder={t('Search invoices')} />
          {store.wide ? <AddButton label={t('invoice.add')} onClick={() => setCreating(true)} /> : null}
        </div>
        <div className="mb-3 overflow-x-auto">
          <SegmentedControl
            scroll
            value={filter}
            onChange={setFilter}
            options={(['all', 'paid', 'unpaid', 'overdue'] as InvoiceFilter[]).map((item) => ({
              id: item,
              label: item === 'all' ? t('All') : t(`invoice.status.${item === 'unpaid' ? 'unpaid' : item}`),
            }))}
          />
        </div>
        {!store.data.invoices.length ? <EmptyState title={t('invoice.empty')} action={t('invoice.add')} onAction={() => setCreating(true)} /> : null}
        {store.data.invoices.length > 0 && !invoices.length ? <EmptyState title={t('No matching invoices')} action={t('web.resetFilters')} onAction={() => { setQuery(''); setFilter('all') }} /> : null}
        <div className="flex flex-col gap-2">
          {invoices.map((invoice) => (
              <div key={invoice.id} className="overflow-hidden rounded-3xl border border-[rgba(15,23,42,0.06)] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                <SwipeRow
                  onOpen={() => setSelectedId(invoice.id)}
                  actions={[
                    ...(!invoice.isPaid ? [{
                      key: 'paid',
                      label: t('web.markPaidShort'),
                      tone: 'income' as const,
                      onClick: () => {
                        void saveInvoice(store.user!.uid, { ...invoice, isPaid: true }).then(() => {
                          feedback.showUndo(t('web.invoicePaid'), t('web.undo'), () => { void saveInvoice(store.user!.uid, { ...invoice, isPaid: false }) })
                        })
                      },
                    }] : []),
                    {
                      key: 'delete',
                      label: t('action.delete'),
                      tone: 'expense' as const,
                      onClick: () => setPendingDelete(invoice),
                    },
                  ]}
                >
                  <div className="flex w-full items-start justify-between gap-3 px-4 py-3 text-start group-data-[open]/swipe:flex-col group-data-[open]/swipe:items-stretch group-data-[open]/swipe:gap-2 group-data-[open]/swipe:px-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                      <Initials name={invoice.clientName} />
                      <div className="min-w-0 overflow-hidden">
                        <strong className="block truncate">{invoice.clientName}</strong>
                        <div className="truncate text-sm text-muted">{t('Due {{a1}}', { a1: new Date(invoice.dueDate).toLocaleDateString(store.locale) })}</div>
                      </div>
                    </div>
                    <div className="flex max-w-[58%] shrink-0 flex-col items-end gap-1 text-end group-data-[open]/swipe:max-w-none group-data-[open]/swipe:flex-row group-data-[open]/swipe:items-center group-data-[open]/swipe:justify-between group-data-[open]/swipe:gap-2">
                      <Money className="block" amount={invoice.amount}>{store.money(invoice.amount)}</Money>
                      <InvoiceBadges invoice={invoice} />
                    </div>
                  </div>
                </SwipeRow>
              </div>
          ))}
        </div>
      </Content>
      {creating ? <InvoiceForm onClose={() => setCreating(false)} /> : null}
      {selected ? <InvoiceSheet invoice={selected} onClose={closeSelected} /> : null}
      {pendingDelete ? (
        <Confirm
          message={t('Are you sure you want to delete this invoice?')}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            void deleteInvoiceDoc(store.user!.uid, pendingDelete.id)
            feedback.showUndo(t('web.invoiceDeleted'), t('web.undo'), () => { void saveInvoice(store.user!.uid, pendingDelete) })
            setPendingDelete(null)
          }}
        />
      ) : null}
    </Screen>
  )
}

function InvoiceSheet({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [menu, setMenu] = useState(false)
  const project = store.data.projects.find((item) => item.id === invoice.projectId)
  const client = store.data.clients.find((item) => item.name === invoice.clientName)
  return (
    <>
      <Sheet title={t('invoice.details')} onClose={onClose} actions={<Button variant="icon" type="button" aria-label={t('web.moreActions')} onClick={() => setMenu((open) => !open)}><MoreHorizontal className="h-4 w-4" /></Button>}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2"><Initials name={invoice.clientName} /><strong>{invoice.clientName}</strong></div>
          <Money className="text-3xl font-bold" amount={invoice.amount}>{store.money(invoice.amount)}</Money>
          <InvoiceBadges invoice={invoice} />
          <div>{t('invoice.dueDate')}: {new Date(invoice.dueDate).toLocaleDateString(store.locale)}</div>
          <div>{project?.name ?? t('invoice.none')}</div>
          {!invoice.isPaid ? (
            <Button type="button" onClick={() => {
              void saveInvoice(store.user!.uid, { ...invoice, isPaid: true }).then(() => {
                feedback.showSuccess(t('web.invoicePaid'))
                onClose()
              })
            }}>{t('web.markPaid')}</Button>
          ) : null}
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
      {editing ? <InvoiceForm invoice={invoice} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this invoice?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteInvoiceDoc(store.user!.uid, invoice.id); onClose() }} /> : null}
    </>
  )
}

export function InvoiceForm({ invoice, projectId: lockedProjectId, onClose }: { invoice?: Invoice; projectId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const [zikui, setZikui] = useState(Boolean(invoice && isZikui(invoice)))
  const [amount, setAmount] = useState(invoice ? invoiceAmountInput(invoice.amount) : '')
  const [clientName, setClientName] = useState(invoice?.clientName ?? '')
  const [useExisting, setUseExisting] = useState(false)
  const [dueDate, setDueDate] = useState(toDateInput(invoice?.dueDate ?? addDays(Date.now(), 30)))
  const [isPaid, setIsPaid] = useState(invoice?.isPaid ?? false)
  const [projectId, setProjectId] = useState(invoice?.projectId ?? lockedProjectId ?? '')
  const amountValue = parseCurrencyInput(amount)
  const valid = Boolean(clientName.trim() && amountValue != null && amountValue > 0)
  const title = invoice
    ? (zikui ? t('invoice.editZikuiTitle') : t('invoice.editTitle'))
    : (zikui ? t('invoice.newZikuiTitle') : t('invoice.newTitle'))
  return (
    <Sheet title={title} variant="form" onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!valid} onClick={() => void save()} />}>
      <div className="flex flex-col gap-3">
        <SegmentedControl
          value={zikui ? 'zikui' : 'invoice'}
          onChange={(value) => {
            const nextZikui = value === 'zikui'
            setZikui(nextZikui)
            if (!invoice) setIsPaid(nextZikui)
          }}
          options={[{ id: 'invoice', label: t('invoice.kind.invoice') }, { id: 'zikui', label: t('invoice.kind.zikui') }]}
        />
        {!invoice && store.data.clients.length ? (
          <SegmentedControl
            value={useExisting ? 'existing' : 'new'}
            onChange={(value) => setUseExisting(value === 'existing')}
            options={[{ id: 'new', label: t('Enter Name') }, { id: 'existing', label: t('Select Existing') }]}
          />
        ) : null}
        {useExisting && !invoice ? (
          <Field label={t('Select a client')}>
            <Select value={clientName} onChange={(e) => setClientName(e.target.value)}>
              <option value="">{t('Select a client')}</option>
              {store.data.clients.map((client) => <option key={client.id} value={client.name}>{client.name}</option>)}
            </Select>
          </Field>
        ) : <Field label={t('invoice.clientName')}><Input value={clientName} onChange={(e) => setClientName(e.target.value)} /></Field>}
        <Field label={t('invoice.amount')}><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(positiveDecimalInput(e.target.value))} /></Field>
        <Field label={t('invoice.dueDate')}><DateField value={dueDate} onChange={setDueDate} /></Field>
        <Toggle checked={isPaid} onChange={setIsPaid} label={t('Paid')} />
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
    if (!valid || amountValue == null) return
    try {
      if (!invoice) await ensureClientByName(store.user!.uid, clientName.trim(), store.data)
      await saveInvoice(store.user!.uid, {
        id: invoice?.id ?? newId(),
        amount: signedInvoiceAmount(amountValue, zikui),
        dueDate: fromDateInput(dueDate),
        isPaid,
        clientName: clientName.trim(),
        createdDate: invoice?.createdDate ?? Date.now(),
        projectId: projectId || null,
        lastModified: Date.now(),
      })
      feedback.showSuccess(invoice && isPaid && !invoice.isPaid ? t('web.invoicePaid') : t('web.saved'))
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}
