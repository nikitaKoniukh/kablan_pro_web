import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { Confirm, EmptyState, Field, Sheet } from '../ui/components'
import { newId } from '../domain/enums'
import { deleteClientDoc, renameClientLinks, saveClient } from '../data/repo'
import type { Client } from '../domain/types'

export function ClientsScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const clients = useMemo(() => store.data.clients.filter((client) => {
    const q = query.toLowerCase()
    return !q || client.name.toLowerCase().includes(q) || (client.email ?? '').toLowerCase().includes(q) || (client.phone ?? '').includes(q)
  }).sort((a, b) => a.name.localeCompare(b.name)), [store.data.clients, query])

  if (route?.startsWith('client:')) {
    const client = store.data.clients.find((item) => item.id === route.slice(7))
    if (client) return <ClientDetail client={client} />
  }

  return (
    <div>
      <div className="topbar">
        <h1>{t('client.title')}</h1>
        <button className="icon-btn" onClick={() => setCreating(true)}>+</button>
      </div>
      <div className="content">
        <input className="search" placeholder={t('Search by name, email, or phone')} value={query} onChange={(e) => setQuery(e.target.value)} />
        {!store.data.clients.length ? <EmptyState title={t('client.empty')} action={t('client.add')} onAction={() => setCreating(true)} /> : null}
        {clients.map((client) => (
          <button key={client.id} className="list-row" onClick={() => store.push(`client:${client.id}`)}>
            <strong>{client.name}</strong>
            <span className="muted">{client.phone ?? client.email ?? ''}</span>
          </button>
        ))}
      </div>
      {creating ? <ClientForm onClose={() => setCreating(false)} /> : null}
    </div>
  )
}

function ClientDetail({ client }: { client: Client }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  return (
    <div>
      <div className="topbar">
        <button className="text-btn" onClick={store.pop}>{t('action.done')}</button>
        <h1>{client.name}</h1>
        <button className="text-btn" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className="content">
        <div className="card stack">
          <div>{client.email ?? t('No contact details')}</div>
          <div>{client.phone}</div>
          <div>{client.address}</div>
          <div>{client.notes}</div>
          <button className="danger-btn" onClick={() => setDeleting(true)}>{t('Delete Client')}</button>
        </div>
      </div>
      {editing ? <ClientForm client={client} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this client?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteClientDoc(store.user!.uid, client.id); store.pop() }} /> : null}
    </div>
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
    <Sheet title={client ? t('client.editTitle') : t('client.newTitle')} onClose={onClose} actions={<button className="text-btn" disabled={!name.trim()} onClick={() => void save()}>{t('action.save')}</button>}>
      <div className="stack">
        <Field label={t('client.name')}><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <input className="field" placeholder={t('client.email')} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" placeholder={t('client.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="field" placeholder={t('client.address')} value={address} onChange={(e) => setAddress(e.target.value)} />
        <textarea placeholder={t('client.notes')} value={notes} onChange={(e) => setNotes(e.target.value)} />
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
