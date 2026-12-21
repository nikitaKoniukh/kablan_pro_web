import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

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
