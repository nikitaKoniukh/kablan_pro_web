import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, DateField, EmptyState, Field, MultiDatePicker, PageHeader, SaveButton, SearchBox, Sheet } from '../ui/components'
import { EXPENSE_CATEGORIES, categoryLabelKey, endOfDay, fromDateInput, newId, startOfDay, toDateInput, usesQuantity } from '../domain/enums'
import { effectiveRate, supportsDaily, supportsHourly } from '../domain/calc'
import { deleteExpenseDoc, saveExpense, uploadReceipt } from '../data/repo'
import { scanFile } from '../data/ocr'
import { guessCategoryFromDescription } from '../domain/ocrParser'
import type { Expense, ExpenseCategory, LaborType } from '../domain/types'
import { ChevronIcon, FilterIcon, ScanIcon } from '../ui/icons'
import { ReceiptThumb } from '../ui/visuals'

export function ExpensesScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ExpenseCategory | ''>('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [creating, setCreating] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [filters, setFilters] = useState(false)

  const filtered = useMemo(() => {
    return store.data.expenses.filter((expense) => {
      if (query && !expense.descriptionText.toLowerCase().includes(query.toLowerCase())) return false
      if (category && expense.category !== category) return false
      if (start && expense.date < startOfDay(fromDateInput(start))) return false
      if (end && expense.date > endOfDay(fromDateInput(end))) return false
      return true
    }).sort((a, b) => b.date - a.date)
  }, [store.data.expenses, query, category, start, end])

  const groups = useMemo(() => {
    const map = new Map<number, Expense[]>()
    for (const expense of filtered) {
      const day = startOfDay(expense.date)
      map.set(day, [...(map.get(day) ?? []), expense])
    }
    return [...map.entries()].sort((a, b) => b[0] - a[0])
  }, [filtered])

  if (route?.startsWith('expense:')) {
    const expense = store.data.expenses.find((item) => item.id === route.slice(8))
    if (expense) return <ExpenseDetail expense={expense} />
  }

  return (
    <div className="screen">
      <PageHeader kicker={t('web.expenseDiary')} title={t('expense.title')} />
      <div className="content">
        <div className="toolbar-actions">
          <AddButton label={t('expense.add')} onClick={() => setCreating(true)} />
          <button className="ghost-btn" type="button" onClick={() => setScanning(true)}><ScanIcon />{t('scan.title')}</button>
          <button className="ghost-btn" type="button" onClick={() => setFilters(true)}><FilterIcon />{t('Filters')}</button>
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder={t('Search expenses')} />
        <div className="chips">
          <button type="button" className={!category ? 'active' : ''} onClick={() => setCategory('')}>{t('All')}</button>
          {EXPENSE_CATEGORIES.map((item) => (
            <button key={item} type="button" className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{t(categoryLabelKey(item))}</button>
          ))}
        </div>
        {!store.data.expenses.length ? <EmptyState title={t('expense.empty')} action={t('expense.add')} onAction={() => setCreating(true)} /> : null}
        {store.data.expenses.length > 0 && !filtered.length ? <EmptyState title={t('No matching expenses')} /> : null}
        {groups.map(([day, items]) => (
          <div key={day} className="day-group">
            <div className="day-head"><strong>{dayHeader(day, store.locale, t)}</strong><span className="money">{store.money(items.reduce((sum, item) => sum + item.amount, 0))}</span></div>
            {items.map((expense) => {
              const project = store.data.projects.find((item) => item.id === expense.projectId)
              return (
                <button key={expense.id} className="expense-row" type="button" onClick={() => store.push(`expense:${expense.id}`)}>
                  <span className="expense-side">
                    <ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />
                    <span className={`cat-${expense.category.toLowerCase()}`}>{t(categoryLabelKey(expense.category))}</span>
                  </span>
                  <span className="expense-main">
                    <strong>{expense.descriptionText}</strong>
                    <span className="muted">{project?.name ?? t('expense.none')}</span>
                  </span>
                  <span className="money">{store.money(expense.amount)}</span>
                </button>
              )
            })}
          </div>
        ))}
      </div>
      {creating ? <ExpenseForm onClose={() => setCreating(false)} /> : null}
      {scanning ? <ScanFlow onClose={() => setScanning(false)} /> : null}
      {filters ? (
        <Sheet title={t('Filter Expenses')} onClose={() => setFilters(false)}>
          <div className="stack">
            <Field label={t('expense.category')}>
              <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory | '')}>
                <option value="">{t('All Categories')}</option>
                {EXPENSE_CATEGORIES.map((item) => <option key={item} value={item}>{t(categoryLabelKey(item))}</option>)}
              </select>
            </Field>
            <Field label={t('From')}><DateField value={start} onChange={setStart} allowEmpty /></Field>
            <Field label={t('To')}><DateField value={end} onChange={setEnd} allowEmpty /></Field>
            <button className="text-btn" type="button" onClick={() => { setCategory(''); setStart(''); setEnd('') }}>{t('Clear All Filters')}</button>
          </div>
        </Sheet>
      ) : null}
    </div>
  )
}

function dayHeader(day: number, locale: string, t: (key: string) => string): string {
  const today = startOfDay(Date.now())
  if (day === today) return t('Today')
  if (day === today - 86400000) return t('Yesterday')
  const date = new Date(day)
  if ((today - day) / 86400000 < 7) return date.toLocaleDateString(locale, { weekday: 'long' })
  return date.toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' })
}

function ExpenseDetail({ expense }: { expense: Expense }) {
  const { t } = useTranslation()
  const store = useStore()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const project = store.data.projects.find((item) => item.id === expense.projectId)
  return (
    <div className="screen">
      <div className="topbar">
        <button className="text-btn back-btn" type="button" onClick={store.pop}><ChevronIcon className="chevron-prev" />{t('action.done')}</button>
        <h1>{t('expense.details')}</h1>
        <button className="text-btn" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</button>
      </div>
      <div className="content">
        <div className="card stack">
          <div className="money" style={{ fontSize: 28, fontWeight: 700 }}>{store.money(expense.amount)}</div>
          <div>{expense.descriptionText}</div>
          <div className={`cat-${expense.category.toLowerCase()}`}>{t(categoryLabelKey(expense.category))}</div>
          <div>{new Date(expense.date).toLocaleDateString(store.locale)}</div>
          <div>{project?.name ?? t('expense.none')}</div>
          {expense.notes ? <div>{expense.notes}</div> : null}
          {expense.receiptImageUri ? <img className="receipt-full" src={expense.receiptImageUri} alt={t('scan.receiptTitle')} /> : null}
          <button className="danger-btn" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</button>
        </div>
      </div>
      {editing ? <ExpenseForm expense={expense} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this expense?')} onCancel={() => setDeleting(false)} onConfirm={() => { void deleteExpenseDoc(store.user!.uid, expense); store.pop() }} /> : null}
    </div>
  )
}

export function ExpenseForm({ expense, projectId, onClose }: { expense?: Expense; projectId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [category, setCategory] = useState<ExpenseCategory>(expense?.category ?? 'MATERIALS')
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '')
  const [description, setDescription] = useState(expense?.descriptionText ?? '')
  const [date, setDate] = useState(toDateInput(expense?.date ?? Date.now()))
  const [selectedProject, setSelectedProject] = useState(expense?.projectId ?? projectId ?? '')
  const [workerId, setWorkerId] = useState(expense?.workerId ?? '')
  const [laborType, setLaborType] = useState<LaborType>(expense?.laborTypeSnapshot ?? 'HOURLY')
  const [units, setUnits] = useState(expense?.unitsWorked != null ? String(expense.unitsWorked) : '')
  const [notes, setNotes] = useState(expense?.notes ?? '')
  const [days, setDays] = useState<string[]>([])
  const worker = store.data.workers.find((item) => item.id === workerId)
  const multiDay = !expense && category === 'LABOR' && laborType === 'DAILY'
  const amountValue = Number((amount || '0').replace(',', '.'))
  const valid = category === 'LABOR' ? Boolean(workerId) && (multiDay ? days.length > 0 : amountValue > 0) : Boolean(description.trim()) && amountValue > 0

  return (
    <Sheet title={expense ? t('Edit Expense') : t('expense.newTitle')} onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!valid} onClick={() => void save()} />}>
      <div className="stack">
        <Field label={t('expense.category')}>
          <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((item) => <option key={item} value={item}>{t(categoryLabelKey(item))}</option>)}
          </select>
        </Field>
        {category === 'LABOR' ? (
          <>
            <Field label={t('labor.selectWorker')}>
              <select value={workerId} onChange={(e) => {
                const next = store.data.workers.find((item) => item.id === e.target.value)
                setWorkerId(e.target.value)
                if (next) {
                  setLaborType(next.laborType)
                  const rate = effectiveRate(next, next.laborType)
                  if (next.laborType === 'SUBCONTRACTOR' && rate) setAmount(String(rate))
                }
              }}>
                <option value="">{t('labor.selectWorkerPrompt')}</option>
                {store.data.workers.map((item) => <option key={item.id} value={item.id}>{item.workerName}</option>)}
              </select>
            </Field>
            {worker && supportsHourly(worker) && supportsDaily(worker) ? (
              <Field label={t('labor.laborType')}>
                <select value={laborType} onChange={(e) => setLaborType(e.target.value as LaborType)}>
                  <option value="HOURLY">{t('labor.type.hourly')}</option>
                  <option value="DAILY">{t('labor.type.daily')}</option>
                </select>
              </Field>
            ) : null}
            {worker && usesQuantity(laborType) && laborType !== 'DAILY' ? (
              <Field label={t('labor.hoursWorked')}>
                <input className="field" inputMode="decimal" value={units} onChange={(e) => {
                  setUnits(e.target.value)
                  const rate = effectiveRate(worker, laborType)
                  if (rate && Number(e.target.value) > 0) setAmount(String(rate * Number(e.target.value)))
                }} />
              </Field>
            ) : null}
            {multiDay ? <Field label={t('Select one or more days')}><MultiDatePicker selected={days} onChange={setDays} locale={store.locale} /></Field> : null}
            <Field label={t('expense.notesOptional')}><textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          </>
        ) : (
          <Field label={t('expense.description')}><input className="field" value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        )}
        <Field label={t('expense.amount')}><input className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        {!multiDay ? <Field label={t('expense.date')}><DateField value={date} onChange={setDate} /></Field> : null}
        <Field label={t('expense.projectOptional')}>
          <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)}>
            <option value="">{t('expense.none')}</option>
            {store.data.projects.filter((item) => item.isActive || item.id === selectedProject).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </Field>
      </div>
    </Sheet>
  )

  async function save() {
    try {
      if (multiDay && worker) {
        const total = amountValue || ((effectiveRate(worker, 'DAILY') ?? 0) * days.length)
        const daily = total / days.length
        for (const day of days) {
          await saveExpense(store.user!.uid, {
            id: newId(), category: 'LABOR', amount: daily, descriptionText: worker.workerName, date: fromDateInput(day),
            projectId: selectedProject || null, workerId: worker.id, unitsWorked: 1, laborTypeSnapshot: 'DAILY', notes: notes || null, receiptImageUri: null, lastModified: Date.now(),
          })
        }
      } else {
        await saveExpense(store.user!.uid, {
          id: expense?.id ?? newId(),
          category,
          amount: amountValue,
          descriptionText: category === 'LABOR' ? (worker?.workerName ?? description) : description,
          date: fromDateInput(date),
          projectId: selectedProject || null,
          workerId: category === 'LABOR' ? workerId || null : null,
          unitsWorked: category === 'LABOR' && units ? Number(units) : null,
          laborTypeSnapshot: category === 'LABOR' ? laborType : null,
          notes: notes || null,
          receiptImageUri: expense?.receiptImageUri ?? null,
          lastModified: Date.now(),
        })
      }
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}

function ScanFlow({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const [busy, setBusy] = useState(false)
  const [review, setReview] = useState<{ amount: string; description: string; date: string; category: ExpenseCategory; projectId: string; preview: string; jpeg: Blob } | null>(null)

  return (
    <Sheet title={review ? t('scan.reviewTitle') : t('scan.title')} onClose={onClose} actions={review ? <SaveButton label={t('action.save')} onClick={() => void save()} /> : null}>
      {!review ? (
        <div className="stack">
          <p>{t('scan.importFooter')}</p>
          <Field label={t('web.chooseFile')}>
            <input type="file" accept="image/*,application/pdf" capture="environment" onChange={(e) => e.target.files?.[0] && void run(e.target.files[0])} />
          </Field>
          {busy ? <p>{t('web.scanWorking')}</p> : null}
        </div>
      ) : (
        <div className="stack">
          <p>{t('scan.reviewHint')}</p>
          <img className="receipt-full" src={review.preview} alt="" />
          <Field label={t('expense.amount')}><input className="field" value={review.amount} onChange={(e) => setReview({ ...review, amount: e.target.value })} /></Field>
          <Field label={t('expense.description')}><input className="field" value={review.description} onChange={(e) => setReview({ ...review, description: e.target.value })} /></Field>
          <Field label={t('expense.date')}><DateField value={review.date} onChange={(date) => setReview({ ...review, date })} /></Field>
          <Field label={t('expense.category')}>
            <select value={review.category} onChange={(e) => setReview({ ...review, category: e.target.value as ExpenseCategory })}>
              {EXPENSE_CATEGORIES.map((item) => <option key={item} value={item}>{t(categoryLabelKey(item))}</option>)}
            </select>
          </Field>
          <Field label={t('expense.projectOptional')}>
            <select value={review.projectId} onChange={(e) => setReview({ ...review, projectId: e.target.value })}>
              <option value="">{t('expense.none')}</option>
              {store.data.projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </Field>
        </div>
      )}
    </Sheet>
  )

  async function run(file: File) {
    setBusy(true)
    try {
      const result = await scanFile(file)
      setReview({
        amount: result.data.amount != null ? String(result.data.amount) : '',
        description: result.data.description || 'Scanned expense',
        date: toDateInput(result.data.date ?? Date.now()),
        category: guessCategoryFromDescription(result.data.description),
        projectId: '',
        preview: result.previewUrl,
        jpeg: result.jpeg,
      })
    } catch {
      store.setError(t('web.scanFailed'))
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!review) return
    const id = newId()
    try {
      const url = await uploadReceipt(store.user!.uid, id, review.jpeg, 'jpg')
      await saveExpense(store.user!.uid, {
        id, category: review.category, amount: Number(review.amount.replace(',', '.')), descriptionText: review.description,
        date: fromDateInput(review.date), projectId: review.projectId || null, workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: url, lastModified: Date.now(),
      })
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}
