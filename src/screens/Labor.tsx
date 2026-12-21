import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, EmptyState, Field, PageHeader, SaveButton, SearchBox, Sheet } from '../ui/components'
import { LABOR_TYPES, newId } from '../domain/enums'
import { workerDaysWorked, workerTotalEarned, workerTotalUnits } from '../domain/calc'
import { canCreateWorker } from '../domain/freeTier'
import { deleteWorkerKeepExpenses, saveWorker } from '../data/repo'
import type { LaborDetails, LaborType } from '../domain/types'
import { ChevronIcon } from '../ui/icons'
import { Initials, ReceiptThumb } from '../ui/visuals'

export function LaborScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [limit, setLimit] = useState(false)
  const workers = useMemo(() => store.data.workers.filter((worker) => {
    const q = query.toLowerCase()
    return !q || worker.workerName.toLowerCase().includes(q) || (worker.notes ?? '').toLowerCase().includes(q)
  }), [store.data.workers, query])

  if (route?.startsWith('worker:')) {
    const worker = store.data.workers.find((item) => item.id === route.slice(7))
    if (worker) return <WorkerDetail worker={worker} />
  }

  const totalCost = store.data.expenses.filter((expense) => expense.category === 'LABOR').reduce((sum, expense) => sum + expense.amount, 0)
  const openCreate = () => canCreateWorker(store.data.workers.length) ? setCreating(true) : setLimit(true)

  return (
    <div className="screen">
      <PageHeader title={t('labor.title')} />
      <div className="content">
        <div className="kpi-row">
          <div className="kpi-card"><div className="label">{t('labor.totalLaborCost')}</div><div className="value money">{store.money(totalCost)}</div></div>
          <div className="kpi-card"><div className="label">{t('labor.totalWorkers')}</div><div className="value">{store.data.workers.length}</div></div>
        </div>
        <div className="toolbar">
          <SearchBox value={query} onChange={setQuery} placeholder={t('labor.searchPrompt')} />
          <AddButton label={t('labor.add')} onClick={openCreate} />
        </div>
        {!store.data.workers.length ? <EmptyState title={t('labor.noLabor')} action={t('labor.add')} onAction={openCreate} /> : null}
        <div className="list">
          {workers.map((worker) => (
            <button key={worker.id} className="list-row" type="button" onClick={() => store.push(`worker:${worker.id}`)}>
              <div className="person-cell">
                <Initials name={worker.workerName} />
                <div>
                  <strong>{worker.workerName}</strong>
                  <div className="muted">{t(`labor.type.${worker.laborType.toLowerCase()}`)}</div>
                </div>
              </div>
              <div className="money">{store.money(workerTotalEarned(worker.id, store.data.expenses))}</div>
            </button>
          ))}
        </div>
      </div>
      {creating ? <WorkerForm onClose={() => setCreating(false)} /> : null}
      {limit ? <Sheet title={t('subscription.upgradeTitle')} onClose={() => setLimit(false)}><p>{t('subscription.workerLimitReached')}</p><p className="muted">{t('web.freePlanNote')}</p></Sheet> : null}
    </div>
  )
}

function WorkerDetail({ worker }: { worker: LaborDetails }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const expenses = store.data.expenses.filter((item) => item.workerId === worker.id)
  return (
    <div className="screen">
      <div className="topbar">
        <button className="text-btn back-btn" type="button" onClick={store.pop}><ChevronIcon className="chevron-prev" />{t('action.done')}</button>
        <h1>{worker.workerName}</h1>
        <button className="text-btn" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className="content">
        <div className="card stack">
          <div className="person-cell"><Initials name={worker.workerName} /><strong>{worker.workerName}</strong></div>
          <div>{t(`labor.type.${worker.laborType.toLowerCase()}`)}</div>
          {worker.hourlyRate != null ? <div>{t('labor.ratePerHour')}: <span className="money">{store.money(worker.hourlyRate)}</span></div> : null}
          {worker.dailyRate != null ? <div>{t('labor.ratePerDay')}: <span className="money">{store.money(worker.dailyRate)}</span></div> : null}
          {worker.contractPrice != null ? <div>{t('labor.contractPrice')}: <span className="money">{store.money(worker.contractPrice)}</span></div> : null}
          <div>{t('labor.totalEarned')}: <span className="money">{store.money(workerTotalEarned(worker.id, store.data.expenses))}</span></div>
          <div>{t('labor.daysWorked')}: {workerDaysWorked(worker.id, store.data.expenses)}</div>
          <div>{workerTotalUnits(worker.id, store.data.expenses)}</div>
          {worker.notes ? <div>{worker.notes}</div> : null}
          <button className="danger-btn" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</button>
        </div>
        {expenses.map((expense) => (
          <button key={expense.id} className="list-row" type="button" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
            <span className="expense-side"><ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />{expense.descriptionText}</span>
            <span className="money">{store.money(expense.amount)}</span>
          </button>
        ))}
      </div>
      {editing ? <WorkerForm worker={worker} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this worker?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteWorkerKeepExpenses(store.user!.uid, worker.id, store.data); store.pop() }} /> : null}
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
    <Sheet title={worker ? t('labor.editTitle') : t('labor.addTitle')} onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!name.trim()} onClick={() => void save()} />}>
      <div className="stack">
        <Field label={t('labor.workerName')}><input className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t('labor.laborType')}>
          <select value={type} onChange={(e) => setType(e.target.value as LaborType)}>
            {LABOR_TYPES.map((item) => <option key={item} value={item}>{t(`labor.type.${item.toLowerCase()}`)}</option>)}
          </select>
        </Field>
        {type === 'SUBCONTRACTOR' ? (
          <Field label={t('labor.contractPrice')}><input className="field" inputMode="decimal" value={contract} onChange={(e) => setContract(e.target.value)} /></Field>
        ) : (
          <>
            <Field label={t('labor.ratePerHour')}><input className="field" inputMode="decimal" value={hourly} onChange={(e) => setHourly(e.target.value)} /></Field>
            <Field label={t('labor.ratePerDay')}><input className="field" inputMode="decimal" value={daily} onChange={(e) => setDaily(e.target.value)} /></Field>
          </>
        )}
        <Field label={t('labor.notes')}><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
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
