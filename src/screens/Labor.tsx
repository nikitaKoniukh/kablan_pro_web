import { MoreHorizontal } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, Content, EmptyState, Field, PageHeader, SaveButton, Screen, SearchBox, Sheet } from '../ui/components'
import { LABOR_TYPES, newId } from '../domain/enums'
import { parseCurrencyInput, positiveDecimalInput, workerDaysWorked, workerTotalEarned, workerTotalUnits } from '../domain/calc'
import { deleteWorkerKeepExpenses, saveWorker } from '../data/repo'
import type { LaborDetails, LaborType } from '../domain/types'
import { Button, Card, Input, Money, Select, Textarea } from '../ui/primitives'
import { ExpenseBadges, Initials, ReceiptThumb } from '../ui/visuals'

export function LaborScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = selectedId ? store.data.workers.find((item) => item.id === selectedId) ?? null : null
  const workers = useMemo(() => store.data.workers.filter((worker) => {
    const q = query.toLowerCase()
    return !q || worker.workerName.toLowerCase().includes(q) || (worker.notes ?? '').toLowerCase().includes(q)
  }), [store.data.workers, query])

  useEffect(() => {
    if (route?.startsWith('worker:')) {
      setSelectedId(route.slice(7))
    }
  }, [route, store.data.workers])

  const totalCost = store.data.expenses.filter((expense) => expense.category === 'LABOR').reduce((sum, expense) => sum + expense.amount, 0)
  const openCreate = () => setCreating(true)
  const closeSelected = () => {
    setSelectedId(null)
    if (route?.startsWith('worker:')) store.popToRoot()
  }

  return (
    <Screen>
      <PageHeader title={t('labor.title')} />
      <Content>
        <div className="mb-3 grid grid-cols-2 gap-3">
          <Card><div className="text-[13px] text-muted">{t('labor.totalLaborCost')}</div><Money className="mt-1 block text-xl font-bold" amount={totalCost}>{store.money(totalCost)}</Money></Card>
          <Card><div className="text-[13px] text-muted">{t('labor.totalWorkers')}</div><div className="mt-1 text-xl font-bold">{store.data.workers.length}</div></Card>
        </div>
        <div className="mb-3 flex items-center gap-3">
          <SearchBox value={query} onChange={setQuery} placeholder={t('labor.searchPrompt')} />
          <AddButton label={t('labor.add')} onClick={openCreate} />
        </div>
        {!store.data.workers.length ? <EmptyState title={t('labor.noLabor')} action={t('labor.add')} onAction={openCreate} /> : null}
        {store.data.workers.length > 0 && !workers.length ? <EmptyState title={t('labor.noLabor')} action={t('web.clearSearch')} onAction={() => setQuery('')} /> : null}
        <div className="flex flex-col gap-2">
          {workers.map((worker) => (
            <button key={worker.id} className="flex w-full items-center justify-between rounded-3xl border border-[rgba(15,23,42,0.06)] bg-white px-4 py-3 text-start shadow-[0_8px_24px_rgba(15,23,42,0.04)] active:scale-[0.98]" type="button" onClick={() => setSelectedId(worker.id)}>
              <div className="flex items-center gap-2">
                <Initials name={worker.workerName} />
                <div>
                  <strong>{worker.workerName}</strong>
                  <div className="text-sm text-muted">{t(`labor.type.${worker.laborType.toLowerCase()}`)}</div>
                </div>
              </div>
              <Money amount={workerTotalEarned(worker.id, store.data.expenses)}>{store.money(workerTotalEarned(worker.id, store.data.expenses))}</Money>
            </button>
          ))}
        </div>
      </Content>
      {creating ? <WorkerForm onClose={() => setCreating(false)} /> : null}
      {selected ? <WorkerSheet worker={selected} onClose={closeSelected} /> : null}
    </Screen>
  )
}

function WorkerSheet({ worker, onClose }: { worker: LaborDetails; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [menu, setMenu] = useState(false)
  const expenses = store.data.expenses.filter((item) => item.workerId === worker.id)
  return (
    <>
      <Sheet title={worker.workerName} onClose={onClose} actions={<Button variant="icon" type="button" aria-label={t('web.moreActions')} onClick={() => setMenu((open) => !open)}><MoreHorizontal className="h-4 w-4" /></Button>}>
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2"><Initials name={worker.workerName} /><strong>{worker.workerName}</strong></div>
          <div>{t(`labor.type.${worker.laborType.toLowerCase()}`)}</div>
          {worker.hourlyRate != null ? <div>{t('labor.ratePerHour')}: <Money>{store.money(worker.hourlyRate)}</Money></div> : null}
          {worker.dailyRate != null ? <div>{t('labor.ratePerDay')}: <Money>{store.money(worker.dailyRate)}</Money></div> : null}
          {worker.contractPrice != null ? <div>{t('labor.contractPrice')}: <Money>{store.money(worker.contractPrice)}</Money></div> : null}
          <div>{t('labor.totalEarned')}: <Money amount={workerTotalEarned(worker.id, store.data.expenses)}>{store.money(workerTotalEarned(worker.id, store.data.expenses))}</Money></div>
          <div>{t('labor.daysWorked')}: {workerDaysWorked(worker.id, store.data.expenses)}</div>
          <div>{worker.laborType === 'HOURLY' ? t('labor.hoursWorked') : t('labor.totalDaysWorked')}: {workerTotalUnits(worker.id, store.data.expenses)}</div>
          {worker.notes ? <div>{worker.notes}</div> : null}
          {expenses.map((expense) => (
            <button key={expense.id} className="flex w-full items-center justify-between rounded-2xl border border-[rgba(15,23,42,0.06)] bg-canvas px-3 py-3 text-start" type="button" onClick={() => store.openRoute('expenses', `expense:${expense.id}`)}>
              <span className="flex items-center gap-2"><ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />{expense.descriptionText}</span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <Money amount={expense.amount}>{store.money(expense.amount)}</Money>
                <ExpenseBadges expense={expense} />
              </span>
            </button>
          ))}
          {menu ? (
            <div className="flex flex-col gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>
              <Button variant="danger" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</Button>
            </div>
          ) : null}
        </div>
      </Sheet>
      {editing ? <WorkerForm worker={worker} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this worker?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteWorkerKeepExpenses(store.user!.uid, worker.id, store.data); onClose() }} /> : null}
    </>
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
    <Sheet title={worker ? t('labor.editTitle') : t('labor.addTitle')} variant="form" onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!name.trim()} onClick={() => void save()} />}>
      <div className="flex flex-col gap-3">
        <Field label={t('labor.workerName')}><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label={t('labor.laborType')}>
          <Select value={type} onChange={(e) => setType(e.target.value as LaborType)}>
            {LABOR_TYPES.map((item) => <option key={item} value={item}>{t(`labor.type.${item.toLowerCase()}`)}</option>)}
          </Select>
        </Field>
        {type === 'SUBCONTRACTOR' ? (
          <Field label={t('labor.contractPrice')}><Input inputMode="decimal" value={contract} onChange={(e) => setContract(positiveDecimalInput(e.target.value))} /></Field>
        ) : (
          <>
            <Field label={t('labor.ratePerHour')}><Input inputMode="decimal" value={hourly} onChange={(e) => setHourly(positiveDecimalInput(e.target.value))} /></Field>
            <Field label={t('labor.ratePerDay')}><Input inputMode="decimal" value={daily} onChange={(e) => setDaily(positiveDecimalInput(e.target.value))} /></Field>
          </>
        )}
        <Field label={t('labor.notes')}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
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
  if (!value.trim()) return null
  return parseCurrencyInput(value)
}
