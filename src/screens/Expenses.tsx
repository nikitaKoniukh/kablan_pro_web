import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../state/store'
import { AddButton, Confirm, Content, DateField, EmptyState, Field, MultiDatePicker, PageHeader, SaveButton, Screen, SearchBox, Sheet } from '../ui/components'
import { EXPENSE_CATEGORIES, categoryLabelKey, endOfDay, fromDateInput, newId, startOfDay, toDateInput, usesQuantity } from '../domain/enums'
import { effectiveRate, expenseAmountInput, isExpenseRefund, parseCurrencyInput, positiveDecimalInput, signedExpenseAmount, supportsDaily, supportsHourly } from '../domain/calc'
import { deleteExpenseDoc, saveExpense, uploadReceipt } from '../data/repo'
import { scanFile } from '../data/ocr'
import { guessCategoryFromDescription } from '../domain/ocrParser'
import type { Expense, ExpenseCategory, LaborType } from '../domain/types'
import { Filter, MoreHorizontal, ScanLine } from 'lucide-react'
import { Button, Card, Input, Money, Select, Textarea } from '../ui/primitives'
import { ExpenseBadges, ReceiptThumb } from '../ui/visuals'
import { SegmentedControl } from '../ui/controls'
import { SwipeRow } from '../ui/swipe'
import { useFeedback } from '../ui/feedback'
import { MotionAnim } from '../ui/lottie'

export function ExpensesScreen() {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const route = store.stack[0]
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ExpenseCategory | 'ALL'>('ALL')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [creating, setCreating] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [filters, setFilters] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null)
  const selected = selectedId ? store.data.expenses.find((item) => item.id === selectedId) ?? null : null

  useEffect(() => {
    if (feedback.createKind === 'expense') {
      setCreating(true)
      feedback.consumeCreate()
    }
    if (feedback.createKind === 'scan') {
      setScanning(true)
      feedback.consumeCreate()
    }
  }, [feedback.createKind])

  useEffect(() => {
    if (route?.startsWith('expense:')) {
      setSelectedId(route.slice(8))
    }
  }, [route, store.data.expenses])

  const filtered = useMemo(() => {
    return store.data.expenses.filter((expense) => {
      if (query && !expense.descriptionText.toLowerCase().includes(query.toLowerCase())) return false
      if (category !== 'ALL' && expense.category !== category) return false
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

  const closeSelected = () => {
    setSelectedId(null)
    if (route?.startsWith('expense:')) store.popToRoot()
  }

  return (
    <Screen>
      <PageHeader kicker={t('web.expenseDiary')} title={t('expense.title')} />
      <Content>
        <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
          {store.wide ? <AddButton label={t('expense.add')} onClick={() => setCreating(true)} /> : null}
          {store.wide ? <Button variant="secondary" type="button" onClick={() => setScanning(true)}><ScanLine className="h-4 w-4" />{t('scan.title')}</Button> : null}
          <Button variant="secondary" type="button" className="min-h-11" onClick={() => setFilters(true)}><Filter className="h-4 w-4" />{t('Filters')}</Button>
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder={t('Search expenses')} />
        <div className="my-3 overflow-x-auto">
          <SegmentedControl
            scroll
            value={category}
            onChange={setCategory}
            options={[{ id: 'ALL', label: t('All') }, ...EXPENSE_CATEGORIES.map((item) => ({ id: item, label: t(categoryLabelKey(item)) }))]}
          />
        </div>
        {!store.data.expenses.length ? <EmptyState title={t('expense.empty')} action={t('expense.add')} onAction={() => setCreating(true)} /> : null}
        {store.data.expenses.length > 0 && !filtered.length ? <EmptyState title={t('No matching expenses')} action={query || category !== 'ALL' || start || end ? t('web.resetFilters') : undefined} onAction={() => { setQuery(''); setCategory('ALL'); setStart(''); setEnd('') }} /> : null}
        {groups.map(([day, items]) => (
          <Card key={day} className="mb-3 overflow-hidden p-0">
            <div className="flex justify-between gap-3 border-b border-line-soft bg-canvas px-4 py-3"><strong>{dayHeader(day, store.locale, t)}</strong><Money amount={items.reduce((sum, item) => sum + item.amount, 0)}>{store.money(items.reduce((sum, item) => sum + item.amount, 0))}</Money></div>
            {items.map((expense) => {
              const project = store.data.projects.find((item) => item.id === expense.projectId)
              return (
                <SwipeRow
                  key={expense.id}
                  onOpen={() => setSelectedId(expense.id)}
                  actions={[{
                    key: 'delete',
                    label: t('action.delete'),
                    tone: 'expense',
                    onClick: () => setPendingDelete(expense),
                  }]}
                >
                  <div className="flex w-full items-center gap-3 border-b border-line-soft px-4 py-3 text-start last:border-0">
                    <ReceiptThumb src={expense.receiptImageUri} alt={t('scan.receiptTitle')} />
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate">{expense.descriptionText}</strong>
                      <span className="text-sm text-muted">{project?.name ?? t('expense.none')} · {t(categoryLabelKey(expense.category))}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <Money amount={expense.amount}>{store.money(expense.amount)}</Money>
                      <ExpenseBadges expense={expense} />
                    </span>
                  </div>
                </SwipeRow>
              )
            })}
          </Card>
        ))}
      </Content>
      {creating ? <ExpenseForm onClose={() => setCreating(false)} /> : null}
      {scanning ? <ScanFlow onClose={() => setScanning(false)} /> : null}
      {selected ? <ExpenseSheet expense={selected} onClose={closeSelected} /> : null}
      {pendingDelete ? (
        <Confirm
          message={t('Are you sure you want to delete this expense?')}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            void deleteExpenseDoc(store.user!.uid, pendingDelete)
            feedback.showUndo(t('web.expenseDeleted'), t('web.undo'), () => { void saveExpense(store.user!.uid, pendingDelete) })
            setPendingDelete(null)
          }}
        />
      ) : null}
      {filters ? (
        <Sheet title={t('Filter Expenses')} onClose={() => setFilters(false)}>
          <div className="flex flex-col gap-3">
            <Field label={t('expense.category')}>
              <Select value={category === 'ALL' ? '' : category} onChange={(e) => setCategory((e.target.value || 'ALL') as ExpenseCategory | 'ALL')}>
                <option value="">{t('All Categories')}</option>
                {EXPENSE_CATEGORIES.map((item) => <option key={item} value={item}>{t(categoryLabelKey(item))}</option>)}
              </Select>
            </Field>
            <Field label={t('From')}><DateField value={start} onChange={setStart} allowEmpty /></Field>
            <Field label={t('To')}><DateField value={end} onChange={setEnd} allowEmpty /></Field>
            <Button variant="ghost" type="button" onClick={() => { setCategory('ALL'); setStart(''); setEnd('') }}>{t('Clear All Filters')}</Button>
          </div>
        </Sheet>
      ) : null}
    </Screen>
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

function ExpenseSheet({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [menu, setMenu] = useState(false)
  const project = store.data.projects.find((item) => item.id === expense.projectId)
  return (
    <>
      <Sheet title={t('expense.details')} onClose={onClose} actions={<Button variant="icon" type="button" aria-label={t('web.moreActions')} onClick={() => setMenu((open) => !open)}><MoreHorizontal className="h-4 w-4" /></Button>}>
        <div className="flex flex-col gap-3">
          <Money className="text-3xl font-bold" amount={expense.amount}>{store.money(expense.amount)}</Money>
          <ExpenseBadges expense={expense} />
          <div>{expense.descriptionText}</div>
          <div>{t(categoryLabelKey(expense.category))}</div>
          <div>{new Date(expense.date).toLocaleDateString(store.locale)}</div>
          <div>{project?.name ?? t('expense.none')}</div>
          {expense.notes ? <div>{expense.notes}</div> : null}
          {expense.receiptImageUri ? <img className="max-h-80 w-full rounded-2xl object-contain" src={expense.receiptImageUri} alt={t('scan.receiptTitle')} /> : null}
          {menu ? (
            <div className="flex flex-col gap-2">
              <Button variant="secondary" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>
              <Button variant="danger" type="button" onClick={() => setDeleting(true)}>{t('action.delete')}</Button>
            </div>
          ) : (
            <Button variant="secondary" type="button" onClick={() => setEditing(true)}>{t('action.edit')}</Button>
          )}
        </div>
      </Sheet>
      {editing ? <ExpenseForm expense={expense} onClose={() => setEditing(false)} /> : null}
      {deleting ? <Confirm message={t('Are you sure you want to delete this expense?')} onCancel={() => setDeleting(false)} onConfirm={() => {
        void deleteExpenseDoc(store.user!.uid, expense)
        feedback.showUndo(t('web.expenseDeleted'), t('web.undo'), () => { void saveExpense(store.user!.uid, expense) })
        onClose()
      }} /> : null}
    </>
  )
}

export function ExpenseForm({ expense, projectId, onClose }: { expense?: Expense; projectId?: string; onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const [refund, setRefund] = useState(Boolean(expense && isExpenseRefund(expense)))
  const [category, setCategory] = useState<ExpenseCategory>(expense?.category ?? 'MATERIALS')
  const [amount, setAmount] = useState(expense ? expenseAmountInput(expense.amount) : '')
  const [description, setDescription] = useState(expense?.descriptionText ?? '')
  const [date, setDate] = useState(toDateInput(expense?.date ?? Date.now()))
  const [selectedProject, setSelectedProject] = useState(expense?.projectId ?? projectId ?? '')
  const [workerId, setWorkerId] = useState(expense?.workerId ?? '')
  const [laborType, setLaborType] = useState<LaborType>(expense?.laborTypeSnapshot ?? 'HOURLY')
  const [units, setUnits] = useState(expense?.unitsWorked != null ? String(Math.abs(expense.unitsWorked)) : '')
  const [notes, setNotes] = useState(expense?.notes ?? '')
  const [days, setDays] = useState<string[]>([])
  const worker = store.data.workers.find((item) => item.id === workerId)
  const multiDay = !expense && category === 'LABOR' && laborType === 'DAILY'
  const parsedAmount = amount.trim() ? parseCurrencyInput(amount) : null
  const amountValue = parsedAmount ?? 0
  const parsedUnits = units.trim() ? parseCurrencyInput(units) : null
  const fallbackDaily = worker ? (effectiveRate(worker, 'DAILY') ?? 0) : 0
  const perDayAmount = amount.trim()
    ? (parsedAmount != null && days.length > 0 ? parsedAmount / days.length : parsedAmount)
    : fallbackDaily
  const valid = category === 'LABOR'
    ? Boolean(workerId) && (multiDay
      ? days.length > 0 && perDayAmount != null && Number.isFinite(perDayAmount) && perDayAmount > 0
      : amountValue > 0 && (!units.trim() || (parsedUnits != null && parsedUnits > 0)))
    : Boolean(description.trim()) && amountValue > 0
  const title = expense
    ? (refund ? t('expense.editRefundTitle') : t('Edit Expense'))
    : (refund ? t('expense.newRefundTitle') : t('expense.newTitle'))

  return (
    <Sheet title={title} variant="form" onClose={onClose} actions={<SaveButton label={t('action.save')} disabled={!valid} onClick={() => void save()} />}>
      <div className="flex flex-col gap-3">
        <SegmentedControl
          value={refund ? 'refund' : 'expense'}
          onChange={(value) => setRefund(value === 'refund')}
          options={[{ id: 'expense', label: t('expense.kind.expense') }, { id: 'refund', label: t('expense.kind.refund') }]}
        />
        <Field label={t('expense.category')}>
          <Select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((item) => <option key={item} value={item}>{t(categoryLabelKey(item))}</option>)}
          </Select>
        </Field>
        {category === 'LABOR' ? (
          <>
            <Field label={t('labor.selectWorker')}>
              <Select value={workerId} onChange={(e) => {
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
              </Select>
            </Field>
            {worker && supportsHourly(worker) && supportsDaily(worker) ? (
              <Field label={t('labor.laborType')}>
                <Select value={laborType} onChange={(e) => setLaborType(e.target.value as LaborType)}>
                  <option value="HOURLY">{t('labor.type.hourly')}</option>
                  <option value="DAILY">{t('labor.type.daily')}</option>
                </Select>
              </Field>
            ) : null}
            {worker && usesQuantity(laborType) && laborType !== 'DAILY' ? (
              <Field label={t('labor.hoursWorked')}>
                <Input inputMode="decimal" value={units} onChange={(e) => {
                  const next = positiveDecimalInput(e.target.value)
                  setUnits(next)
                  const rate = effectiveRate(worker, laborType)
                  const parsed = parseCurrencyInput(next)
                  if (rate && parsed != null && parsed > 0) setAmount(String(rate * parsed))
                }} />
              </Field>
            ) : null}
            {multiDay ? <Field label={t('Select one or more days')}><MultiDatePicker selected={days} onChange={setDays} locale={store.locale} /></Field> : null}
            <Field label={t('expense.notesOptional')}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          </>
        ) : (
          <Field label={t('expense.description')}><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        )}
        <Field label={t('expense.amount')}><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(positiveDecimalInput(e.target.value))} /></Field>
        {!multiDay ? <Field label={t('expense.date')}><DateField value={date} onChange={setDate} /></Field> : null}
        <Field label={t('expense.projectOptional')}>
          <Select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)}>
            <option value="">{t('expense.none')}</option>
            {store.data.projects.filter((item) => item.isActive || item.id === selectedProject).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        </Field>
      </div>
    </Sheet>
  )

  async function save() {
    if (!valid) return
    try {
      if (multiDay && worker) {
        const total = amount.trim() ? (parsedAmount ?? 0) : fallbackDaily * days.length
        const daily = days.length ? total / days.length : 0
        if (!Number.isFinite(daily) || daily <= 0) return
        for (const day of days) {
          await saveExpense(store.user!.uid, {
            id: newId(), category: 'LABOR', amount: signedExpenseAmount(daily, refund), descriptionText: worker.workerName, date: fromDateInput(day),
            projectId: selectedProject || null, workerId: worker.id, unitsWorked: 1, laborTypeSnapshot: 'DAILY', notes: notes || null, receiptImageUri: null, lastModified: Date.now(),
          })
        }
      } else {
        if (!Number.isFinite(amountValue) || amountValue <= 0) return
        if (category !== 'LABOR' && !description.trim()) return
        await saveExpense(store.user!.uid, {
          id: expense?.id ?? newId(),
          category,
          amount: signedExpenseAmount(amountValue, refund),
          descriptionText: category === 'LABOR' ? (worker?.workerName ?? description) : description.trim(),
          date: fromDateInput(date),
          projectId: selectedProject || null,
          workerId: category === 'LABOR' ? workerId || null : null,
          unitsWorked: category === 'LABOR' && units.trim() ? parsedUnits : null,
          laborTypeSnapshot: category === 'LABOR' ? laborType : null,
          notes: notes || null,
          receiptImageUri: expense?.receiptImageUri ?? null,
          lastModified: Date.now(),
        })
      }
      feedback.showSuccess(t('web.saved'))
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}

export function ScanFlow({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const feedback = useFeedback()
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState<'upload' | 'scan' | 'draft'>('upload')
  const [review, setReview] = useState<{ amount: string; description: string; date: string; category: ExpenseCategory; projectId: string; preview: string; jpeg: Blob } | null>(null)
  const parsedAmount = review ? parseCurrencyInput(review.amount) : null
  const canSave = Boolean(review && parsedAmount != null && parsedAmount > 0 && review.description.trim().length > 0)

  return (
    <Sheet title={review ? t('scan.reviewTitle') : t('scan.title')} variant="form" onClose={onClose} actions={review ? <SaveButton label={t('action.save')} disabled={!canSave} onClick={() => void save()} /> : null}>
      {!review ? (
        <div className="flex flex-col gap-3">
          <p>{t('scan.importFooter')}</p>
          <label
            className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-brand/40 bg-brand-soft px-4 py-6 text-center"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const file = event.dataTransfer.files[0]
              if (file) void run(file)
            }}
          >
            <ScanLine className="h-6 w-6 text-brand" />
            <span className="text-sm font-semibold text-brand">{t('web.dropzone')}</span>
            <span className="text-xs text-muted">{t('web.chooseFile')} · {t('web.takePhoto')}</span>
            <input className="sr-only" type="file" accept="image/*,application/pdf" capture="environment" onChange={(e) => e.target.files?.[0] && void run(e.target.files[0])} />
          </label>
          {busy ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <MotionAnim kind="scan" className="h-36 w-36" />
              <SegmentedControl
                value={stage}
                onChange={() => undefined}
                options={[
                  { id: 'upload', label: t('web.scanUploading') },
                  { id: 'scan', label: t('web.scanScanning') },
                  { id: 'draft', label: t('web.scanDraft') },
                ]}
              />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p>{t('scan.reviewHint')}</p>
          <img className="max-h-80 w-full rounded-2xl object-contain" src={review.preview} alt="" />
          <Field label={t('expense.amount')}><Input inputMode="decimal" value={review.amount} onChange={(e) => setReview({ ...review, amount: positiveDecimalInput(e.target.value) })} /></Field>
          <Field label={t('expense.description')}><Input value={review.description} onChange={(e) => setReview({ ...review, description: e.target.value })} /></Field>
          <Field label={t('expense.date')}><DateField value={review.date} onChange={(date) => setReview({ ...review, date })} /></Field>
          <Field label={t('expense.category')}>
            <Select value={review.category} onChange={(e) => setReview({ ...review, category: e.target.value as ExpenseCategory })}>
              {EXPENSE_CATEGORIES.map((item) => <option key={item} value={item}>{t(categoryLabelKey(item))}</option>)}
            </Select>
          </Field>
          <Field label={t('expense.projectOptional')}>
            <Select value={review.projectId} onChange={(e) => setReview({ ...review, projectId: e.target.value })}>
              <option value="">{t('expense.none')}</option>
              {store.data.projects.filter((item) => item.isActive || item.id === review.projectId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
          </Field>
        </div>
      )}
    </Sheet>
  )

  async function run(file: File) {
    setBusy(true)
    setStage('upload')
    const scanTimer = window.setTimeout(() => setStage('scan'), 400)
    try {
      const result = await scanFile(file)
      setStage('draft')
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
      window.clearTimeout(scanTimer)
      setBusy(false)
    }
  }

  async function save() {
    if (!review || !canSave) return
    const amount = parseCurrencyInput(review.amount)
    if (amount == null || amount <= 0 || !review.description.trim()) return
    const id = newId()
    try {
      const url = await uploadReceipt(store.user!.uid, id, review.jpeg, 'jpg')
      await saveExpense(store.user!.uid, {
        id, category: review.category, amount, descriptionText: review.description.trim(),
        date: fromDateInput(review.date), projectId: review.projectId || null, workerId: null, unitsWorked: null, laborTypeSnapshot: null, notes: null, receiptImageUri: url, lastModified: Date.now(),
      })
      feedback.showSuccess(t('web.saved'))
      onClose()
    } catch (error) {
      store.setError(error instanceof Error ? error.message : t('general.genericError'))
    }
  }
}
