import { MoreHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, Content, EmptyState, Field, PageHeader, SaveButton, Screen, SearchBox, Sheet } from '../ui/components'
import { newId } from '../domain/enums'
import { deleteClientDoc, renameClientLinks, saveClient } from '../data/repo'
import type { Client } from '../domain/types'
import { Button, Input, Textarea } from '../ui/primitives'
import { Initials } from '../ui/visuals'

export function ClientsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = selectedId ? store.data.clients.find((item) => item.id === selectedId) ?? null : null
  const clients = useMemo(() => store.data.clients.filter((client) => {
    const q = query.toLowerCase()
    return !q || client.name.toLowerCase().includes(q) || (client.email ?? '').toLowerCase().includes(q) || (client.phone ?? '').includes(q)
  }).sort((a, b) => a.name.localeCompare(b.name)), [store.data.clients, query])

  useEffect(() => {
    if (route?.startsWith('client:')) {
      setSelectedId(route.slice(7))
    }
  }, [route, store.data.clients])

  const closeSelected = () => {
    setSelectedId(null)
    if (route?.startsWith('client:')) store.popToRoot()
  }

  return (
    <Screen>
      <PageHeader title={t('client.title')} />
      <Content>
        <div className="mb-3 flex items-center gap-3">
          <SearchBox value={query} onChange={setQuery} placeholder={t('Search by name, email, or phone')} />
          <AddButton label={t('client.add')} onClick={() => setCreating(true)} />
        </div>
        {!store.data.clients.length ? <EmptyState title={t('client.empty')} action={t('client.add')} onAction={() => setCreating(true)} /> : null}
        {store.data.clients.length > 0 && !clients.length ? <EmptyState title={t('client.empty')} action={t('web.clearSearch')} onAction={() => setQuery('')} /> : null}
        <div className="flex flex-col gap-2">
          {clients.map((client) => (
            <button key={client.id} className="flex w-full items-center justify-between rounded-3xl border border-[rgba(15,23,42,0.06)] bg-white px-4 py-3 text-start shadow-[0_8px_24px_rgba(15,23,42,0.04)] active:scale-[0.98]" type="button" onClick={() => setSelectedId(client.id)}>
              <span className="flex items-center gap-2"><Initials name={client.name} /><strong>{client.name}</strong></span>
              <span className="text-sm text-muted">{client.phone ?? client.email ?? ''}</span>
            </button>
          ))}
        </div>
      </Content>
      {creating ? <ClientForm onClose={() => setCreating(false)} /> : null}
      {selected ? <ClientSheet client={selected} onClose={closeSelected} /> : null}
    </Screen>
  )
}

function ClientSheet({ client, onClose }: { client: Client; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [menu, setMenu] = useState(false)
  return (
    <>
      <Sheet title={client.name} onClose={onClose} actions={<Button variant="icon" type="button" aria-label={t('web.moreActions')} onClick={() => setMenu((open) => !open)}><MoreHorizontal className="h-4 w-4" /></Button>}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2"><Initials name={client.name} className="h-10 w-10" /><strong>{client.name}</strong></div>
          <div>{client.email ?? t('No contact details')}</div>
          <div>{client.phone}</div>
          <div>{client.address}</div>
          <div>{client.notes}</div>
          {client.phone ? <Button type="button" onClick={() => { window.location.href = `tel:${client.phone}` }}>{t('web.call')}</Button> : null}
          {client.email ? <Button variant="secondary" type="button" onClick={() => { window.location.href = `mailto:${client.email}` }}>{t('web.email')}</Button> : null}
          {menu ? (
            <div className="flex flex-col gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>
              <Button variant="danger" type="button" onClick={() => setDeleting(true)}>{t('Delete Client')}</Button>
            </div>
          ) : null}
        </div>
      </Sheet>
      {editing ? <ClientForm client={client} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this client?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteClientDoc(store.user!.uid, client.id); onClose() }} /> : null}
    </>
  )
}

function ClientForm({ client, onClose }: { client?: Client; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [name, setName] = useState(client?.name ?? '')
  const [email, setEmail] = useState(client?.email ?? '')
  const [phone, setPhone] = useState(client?.phone ?? '')
  const [address, setAddress] = useState(client?.address ?? '')
  const [notes, setNotes] = useState(client?.notes ?? '')
  return (
    <Sheet title={client ? t('client.editTitle') : t('client.newTitle')} variant="form" onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!name.trim()} onClick={() => void save()} />}>
      <div className="flex flex-col gap-3">
        <Field label={t('client.name')}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t('client.email')}><Input value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label={t('client.phone')}><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label={t('client.address')}><Input value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
        <Field label={t('client.notes')}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      </div>
    </Sheet>
  )
  async function save() {
    const next = {
      id: client?.id ?? newId(),
      name: name.trim(),
      email: email || null,
      phone: phone || null,
      address: address || null,
      notes: notes || null,
      lastModified: Date.now(),
    }
    await saveClient(store.user!.uid, next)
    if (client && client.name !== next.name) await renameClientLinks(store.user!.uid, client.name, next.name, store.data)
    onClose()
  }
}
