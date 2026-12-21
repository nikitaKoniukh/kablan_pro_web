import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toDateInput } from '../domain/enums'

export function Sheet({ title, onClose, children, actions }: { title: string; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <header>
          <button className="text-btn" onClick={onClose}>{t('action.cancel')}</button>
          <strong>{title}</strong>
          <div>{actions}</div>
        </header>
        {children}
      </div>
    </div>
  )
}

export function EmptyState({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="empty">
      <p>{title}</p>
      {action && onAction ? <button className="primary-btn" onClick={onAction}>{action}</button> : null}
    </div>
  )
}

export function Confirm({ message, onCancel, onConfirm }: { message: string; onCancel: () => void; onConfirm: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="sheet-backdrop" onClick={onCancel}>
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <p>{message}</p>
        <div className="row">
          <button className="text-btn" onClick={onCancel}>{t('action.cancel')}</button>
          <button className="danger-btn" onClick={onConfirm}>{t('action.delete')}</button>
        </div>
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="stack">
      <span className="muted">{label}</span>
      {children}
    </label>
  )
}

export function MultiDatePicker({ selected, onChange, locale }: { selected: string[]; onChange: (days: string[]) => void; locale: string }) {
  const { t } = useTranslation()
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const selectedSet = useMemo(() => new Set(selected), [selected])
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const weekdayLabels = Array.from({ length: 7 }, (_, index) => new Date(2026, 7, 2 + index).toLocaleDateString(locale, { weekday: 'short' }))

  return (
    <div className="stack">
      <div className="row">
        <button className="text-btn" type="button" onClick={() => setCursor(new Date(year, month - 1, 1))}>‹</button>
        <strong>{cursor.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}</strong>
        <button className="text-btn" type="button" onClick={() => setCursor(new Date(year, month + 1, 1))}>›</button>
      </div>
      <p className={selected.length ? 'green' : 'orange'}>
        {selected.length === 0 ? t('Select one or more days') : selected.length === 1 ? t('web.daySelected') : t('web.daysSelected', { a1: selected.length })}
      </p>
      <div className="calendar">
        {weekdayLabels.map((label) => <div key={label} className="dow">{label}</div>)}
        {Array.from({ length: firstWeekday }, (_, index) => <span key={`pad-${index}`} />)}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = toDateInput(new Date(year, month, index + 1).getTime())
          const active = selectedSet.has(day)
          return (
            <button
              key={day}
              type="button"
              className={active ? 'selected' : ''}
              onClick={() => onChange(active ? selected.filter((item) => item !== day) : [...selected, day].sort())}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}
