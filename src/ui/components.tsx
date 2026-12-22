import * as Dialog from '@radix-ui/react-dialog'
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toDateInput } from '../domain/enums'
import { cn } from '../lib/cn'
import { MotionAnim } from './lottie'
import { useIsMobileSheet } from './motion'
import { Button, Input } from './primitives'

export function Sheet({ title, onClose, children, actions, variant = 'view' }: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode; variant?: 'view' | 'form' }) {
  const { t } = useTranslation()
  const mobile = useIsMobileSheet()
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px]" />
        <Dialog.Content
          className={cn(
            'fixed z-50 overflow-auto border border-[rgba(15,23,42,0.06)] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.16)]',
            mobile
              ? 'sheet-spring inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[28px] p-4 pb-[calc(20px+env(safe-area-inset-bottom))]'
              : 'panel-slide inset-y-0 end-0 h-dvh w-[min(420px,100%)] rounded-none border-s p-5',
          )}
        >
          {mobile ? <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D9DEE7]" /> : null}
          <header className="mb-4 flex items-center justify-between gap-2">
            <Button variant="ghost" type="button" className="min-h-11" onClick={onClose}>{variant === 'form' ? t('action.cancel') : t('web.close')}</Button>
            <Dialog.Title className="min-w-0 truncate text-base font-semibold">{title}</Dialog.Title>
            <div className="flex min-w-16 justify-end">{actions ?? <Button variant="icon" type="button" aria-label={t('web.close')} onClick={onClose}><X className="h-4 w-4" /></Button>}</div>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function EmptyState({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="px-4 py-10 text-center text-muted">
      <MotionAnim kind="empty" className="mx-auto mb-3 h-28 w-28" />
      <p>{title}</p>
      {action && onAction ? <Button className="mt-4" type="button" onClick={onAction}>{action}</Button> : null}
    </div>
  )
}

export function Confirm({ message, onCancel, onConfirm }: { message: string; onCancel: () => void; onConfirm: () => void }) {
  const { t } = useTranslation()
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onCancel() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(420px,calc(100%-32px))] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[rgba(15,23,42,0.06)] bg-white p-5 shadow-[0_24px_60px_rgba(15,23,42,0.16)]">
          <Dialog.Title className="sr-only">{t('action.delete')}</Dialog.Title>
          <p className="text-sm leading-6">{message}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" type="button" onClick={onCancel}>{t('action.cancel')}</Button>
            <Button variant="danger" type="button" onClick={onConfirm}>{t('action.delete')}</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      {children}
    </label>
  )
}

export function PageHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex items-end justify-between gap-3 bg-canvas/90 px-5 py-4 backdrop-blur md:px-7 md:pt-6">
      <div className="min-w-0">
        {kicker ? <div className="mb-0.5 text-[13px] text-muted">{kicker}</div> : null}
        <h1 className="m-0 text-[28px] font-semibold tracking-tight">{title}</h1>
      </div>
      {children}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="relative flex min-w-0 flex-1 items-center">
      <Search className="pointer-events-none absolute start-3 h-4 w-4 text-muted" />
      <Input className="h-11 rounded-full ps-9" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" onClick={onClick}>
      <Plus className="h-4 w-4" />
      {label}
    </Button>
  )
}

export function SaveButton({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick: () => void }) {
  return <Button type="button" disabled={disabled} onClick={onClick}>{label}</Button>
}

function localeTag(language: string): string {
  if (language === 'he') return 'he-IL'
  if (language === 'ru') return 'ru-RU'
  return 'en-US'
}

function weekStartFor(language: string): number {
  return language === 'ru' ? 1 : 0
}

function weekdayLabels(language: string): string[] {
  const start = weekStartFor(language)
  if (language === 'he') {
    const labels = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש']
    return [...labels.slice(start), ...labels.slice(0, start)]
  }
  const sunday = new Date(2026, 0, 4)
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(sunday)
    date.setDate(sunday.getDate() + ((index + start) % 7))
    return date.toLocaleDateString(localeTag(language), { weekday: 'narrow' })
  })
}

function monthTitle(cursor: Date, language: string): string {
  return cursor.toLocaleDateString(localeTag(language), { month: 'long', year: 'numeric' })
}

function formatDateValue(value: string, language: string): string {
  if (!value) return ''
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return new Date(year, month - 1, day).toLocaleDateString(localeTag(language))
}

function MonthNav({ cursor, onCursor }: { cursor: Date; onCursor: (next: Date) => void }) {
  const { i18n, t } = useTranslation()
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const rtl = i18n.dir() === 'rtl'
  const PrevIcon = rtl ? ChevronRight : ChevronLeft
  const NextIcon = rtl ? ChevronLeft : ChevronRight
  return (
    <div className="mb-1 flex items-center justify-between gap-3">
      <Button variant="icon" type="button" aria-label={t('onboarding.back')} onClick={() => onCursor(new Date(year, month - 1, 1))}>
        <PrevIcon className="h-4 w-4" />
      </Button>
      <strong>{monthTitle(cursor, i18n.language)}</strong>
      <Button variant="icon" type="button" aria-label={t('onboarding.next')} onClick={() => onCursor(new Date(year, month + 1, 1))}>
        <NextIcon className="h-4 w-4" />
      </Button>
    </div>
  )
}

function MonthGrid({ cursor, language, renderDay }: { cursor: Date; language: string; renderDay: (day: string, label: number) => ReactNode }) {
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const offset = (firstWeekday - weekStartFor(language) + 7) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  return (
    <div className="calendar">
      {weekdayLabels(language).map((label, index) => <div key={`${label}-${index}`} className="dow">{label}</div>)}
      {Array.from({ length: offset }, (_, index) => <span key={`pad-${index}`} />)}
      {Array.from({ length: daysInMonth }, (_, index) => {
        const day = toDateInput(new Date(year, month, index + 1).getTime())
        return renderDay(day, index + 1)
      })}
    </div>
  )
}

export function DateField({ value, onChange, allowEmpty = false }: { value: string; onChange: (value: string) => void; allowEmpty?: boolean }) {
  const { i18n, t } = useTranslation()
  const [open, setOpen] = useState(false)
  const parsed = value ? value.split('-').map(Number) : []
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    const year = parsed[0] || now.getFullYear()
    const month = parsed[1] ? parsed[1] - 1 : now.getMonth()
    return new Date(year, month, 1)
  })
  const display = formatDateValue(value, i18n.language)
  return (
    <div className="flex flex-col gap-2">
      <button className={cn('h-10 w-full rounded-xl border border-line bg-white px-3 text-start text-sm', display ? 'text-ink' : 'text-muted')} type="button" onClick={() => setOpen((current) => !current)}>
        {display || t('expense.date')}
      </button>
      {allowEmpty && value ? <Button variant="ghost" type="button" onClick={() => onChange('')}>{t('web.clearDate')}</Button> : null}
      {open ? (
        <div className="flex flex-col gap-3">
          <MonthNav cursor={cursor} onCursor={setCursor} />
          <MonthGrid
            cursor={cursor}
            language={i18n.language}
            renderDay={(day, label) => (
              <button key={day} type="button" className={day === value ? 'selected' : ''} onClick={() => { onChange(day); setOpen(false) }}>
                {label}
              </button>
            )}
          />
        </div>
      ) : null}
    </div>
  )
}

export function MultiDatePicker({ selected, onChange, locale }: { selected: string[]; onChange: (days: string[]) => void; locale: string }) {
  const { i18n, t } = useTranslation()
  const language = locale.startsWith('he') ? 'he' : locale.startsWith('ru') ? 'ru' : i18n.language
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const selectedSet = useMemo(() => new Set(selected), [selected])
  return (
    <div className="flex flex-col gap-3">
      <MonthNav cursor={cursor} onCursor={setCursor} />
      <p className={selected.length ? 'text-income' : 'text-muted'}>
        {selected.length === 0 ? t('Select one or more days') : selected.length === 1 ? t('web.daySelected') : t('web.daysSelected', { a1: selected.length })}
      </p>
      <MonthGrid
        cursor={cursor}
        language={language}
        renderDay={(day, label) => {
          const active = selectedSet.has(day)
          return (
            <button
              key={day}
              type="button"
              className={active ? 'selected' : ''}
              onClick={() => onChange(active ? selected.filter((item) => item !== day) : [...selected, day].sort())}
            >
              {label}
            </button>
          )
        }}
      />
    </div>
  )
}

export function Screen({ children }: { children: ReactNode }) {
  return <div className="flex min-h-full flex-col">{children}</div>
}

export function Content({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex-1 px-5 pb-[calc(8.5rem+env(safe-area-inset-bottom))] md:px-7 md:pb-8', className)}>{children}</div>
}

export function BackBar({ title, onBack, action }: { title: string; onBack: () => void; action?: ReactNode }) {
  const { i18n, t } = useTranslation()
  const Icon = i18n.dir() === 'rtl' ? ChevronRight : ChevronLeft
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-canvas/90 px-5 py-4 backdrop-blur md:px-7">
      <Button variant="ghost" type="button" className="min-h-11 px-0" onClick={onBack}>
        <Icon className="h-4 w-4" />
        {t('onboarding.back')}
      </Button>
      <h1 className="m-0 truncate text-lg font-semibold">{title}</h1>
      <div>{action}</div>
    </div>
  )
}
