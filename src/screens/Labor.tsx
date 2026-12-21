import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { Confirm, EmptyState, Field, Sheet } from '../ui/components'
import { LABOR_TYPES, newId } from '../domain/enums'
import { workerDaysWorked, workerTotalEarned, workerTotalUnits } from '../domain/calc'
import { canCreateWorker } from '../domain/freeTier'
import { deleteWorkerKeepExpenses, saveWorker } from '../data/repo'
import type { LaborDetails, LaborType } from '../domain/types'

export function LaborScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [limit, setLimit] = useState(false)
  const [deleting, setDeleting] = useState<LaborDetails | null>(null)
  const workers = useMemo(() => store.data.workers.filter((worker) => {
    const q = query.toLowerCase()
    return !q || worker.workerName.toLowerCase().includes(q) || (worker.notes ?? '').toLowerCase().includes(q)
  }), [store.data.workers, query])

  if (route?.startsWith('worker:')) {
    const worker = store.data.workers.find((item) => item.id === route.slice(7))
    if (worker) return <WorkerDetail worker={worker} />
  }

  const totalCost = store.data.expenses.filter((expense) => expense.category === 'LABOR').reduce((sum, expense) => sum + expense.amount, 0)

  return (
    <div>
      <div className="topbar">
        <h1>{t('labor.title')}</h1>
        <button className="icon-btn" onClick={() => canCreateWorker(store.data.workers.length) ? setCreating(true) : setLimit(true)}>+</button>
      </div>
      <div className="content">
        <div className="card row"><span>{t('labor.totalLaborCost')}</span><strong>{store.money(totalCost)}</strong><span>{store.data.workers.length} {t('labor.totalWorkers')}</span></div>
        <input className="search" placeholder={t('labor.searchPrompt')} value={query} onChange={(e) => setQuery(e.target.value)} />
        {!store.data.workers.length ? <EmptyState title={t('labor.noLabor')} action={t('labor.add')} onAction={() => canCreateWorker(0) ? setCreating(true) : setLimit(true)} /> : null}
        {workers.map((worker) => (
          <button key={worker.id} className="list-row" onClick={() => store.push(`worker:${worker.id}`)}>
            <div><strong>{worker.workerName}</strong><div className="muted">{t(`labor.type.${worker.laborType.toLowerCase()}`)}</div></div>
            <div>
              <div>{store.money(workerTotalEarned(worker.id, store.data.expenses))}</div>
              <button className="danger-btn" onClick={(event) => { event.stopPropagation(); setDeleting(worker) }}>{t('action.delete')}</button>
            </div>
          </button>
        ))}
      </div>
      {creating ? <WorkerForm onClose={() => setCreating(false)} /> : null}
      {limit ? <Sheet title={t('subscription.upgradeTitle')} onClose={() => setLimit(false)}><p>{t('subscription.workerLimitReached')}</p><p className="muted">{t('web.freePlanNote')}</p></Sheet> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this worker?')} onCancel={() => setDeleting(null)} onConfirm={() => { void deleteWorkerKeepExpenses(store.user!.uid, deleting.id, store.data); setDeleting(null) }} /> : null}
    </div>
  )
}

function WorkerDetail({ worker }: { worker: LaborDetails }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const expenses = store.data.expenses.filter((item) => item.workerId === worker.id)
  return (
    <div>
      <div className="topbar">
        <button className="text-btn" onClick={store.pop}>{t('action.done')}</button>
        <h1>{worker.workerName}</h1>
        <button className="text-btn" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className="content">
        <div className="card stack">
          <div>{t(`labor.type.${worker.laborType.toLowerCase()}`)}</div>
          {worker.hourlyRate != null ? <div>{t('labor.ratePerHour')}: {store.money(worker.hourlyRate)}</div> : null}
          {worker.dailyRate != null ? <div>{t('labor.ratePerDay')}: {store.money(worker.dailyRate)}</div> : null}
          {worker.contractPrice != null ? <div>{t('labor.contractPrice')}: {store.money(worker.contractPrice)}</div> : null}
          <div>{t('labor.totalEarned')}: {store.money(workerTotalEarned(worker.id, store.data.expenses))}</div>
          <div>{t('labor.daysWorked')}: {workerDaysWorked(worker.id, store.data.expenses)}</div>
          <div>{workerTotalUnits(worker.id, store.data.expenses)}</div>
          {worker.notes ? <div>{worker.notes}</div> : null}
        </div>
        {expenses.map((expense) => (
          <button key={expense.id} className="list-row" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
            <span>{expense.descriptionText}</span><span>{store.money(expense.amount)}</span>
          </button>
        ))}
      </div>
      {editing ? <WorkerForm worker={worker} onClose={() => setEditing(false)} /> : null}
    </div>
  )
}

function WorkerForm({ worker, onClose }: { worker?: LaborDetails; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [name, setName] = useState(worker?.workerName ?? '')
  const [type, setType] = useState<LaborType>(worker?.laborType ?? 'HOURLY')
  const [hourly, setHourly] = useState(worker?.hourlyRate != null ? String(worker.hourlyRate) : '')
  const [daily, setDaily] = useState(worker?.dailyRate != null ? String(worker.dailyRate) : '')
  const [contract, setContract] = useState(worker?.contractPrice != null ? String(worker.contractPrice) : '')
  const [notes, setNotes] = useState(worker?.notes ?? '')
  return (
    <Sheet title={worker ? t('labor.editTitle') : t('labor.addTitle')} onClose={onClose} actions={<button className="text-btn" disabled={!name.trim()} onClick={() => void save()}>{t('action.save')}</button>}>
      <div className="stack">
        <Field label={t('labor.workerName')}><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <select value={type} onChange={(e) => setType(e.target.value as LaborType)}>
          {LABOR_TYPES.map((item) => <option key={item} value={item}>{t(`labor.type.${item.toLowerCase()}`)}</option>)}
        </select>
        {type === 'SUBCONTRACTOR' ? <input className="field" placeholder={t('labor.contractPrice')} value={contract} onChange={(e) => setContract(e.target.value)} /> : (
          <>
            <input className="field" placeholder={t('labor.ratePerHour')} value={hourly} onChange={(e) => setHourly(e.target.value)} />
            <input className="field" placeholder={t('labor.ratePerDay')} value={daily} onChange={(e) => setDaily(e.target.value)} />
          </>
        )}
        <textarea placeholder={t('labor.notesPlaceholder')} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Sheet>
  )
  async function save() {
    await saveWorker(store.user!.uid, {
      id: worker?.id ?? newId(),
      workerName: name.trim(),
      laborType: type,
      hourlyRate: type === 'SUBCONTRACTOR' ? null : num(hourly),
      dailyRate: type === 'SUBCONTRACTOR' ? null : num(daily),
      contractPrice: type === 'SUBCONTRACTOR' ? num(contract) : worker?.contractPrice ?? null,
      notes: notes || null,
      createdDate: worker?.createdDate ?? Date.now(),
      lastModified: Date.now(),
    })
    onClose()
  }
}

function num(value: string): number | null {
  const parsed = Number(value.replace(',', '.'))
  return value.trim() && Number.isFinite(parsed) ? parsed : null
}
