import { Receipt } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { invoiceStatus, isExpenseRefund, isZikui } from '../domain/calc'
import type { Expense, Invoice } from '../domain/types'
import { cn } from '../lib/cn'
import { Badge } from './primitives'

const COVERS = ['/covers/cover-apartment.jpg', '/covers/cover-balcony.jpg', '/covers/cover-office.jpg']

function hash(value: string): number {
  let result = 0
  for (const char of value) result = (result * 33 + char.charCodeAt(0)) >>> 0
  return result
}

export function projectCoverSrc(id: string, title: string): string {
  return COVERS[hash(id || title) % COVERS.length]
}

export function ProjectCover({ id, title, className }: { id: string; title: string; className?: string }) {
  return <img src={projectCoverSrc(id, title)} alt={title} className={cn('object-cover', className)} />
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const second = parts.length > 1 ? parts[1]?.[0] ?? '' : parts[0]?.[1] ?? ''
  const letters = `${first}${second}`.toLocaleUpperCase() || '?'
  return (
    <span className={cn('inline-grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-bold text-brand', className)} aria-hidden="true">
      {letters}
    </span>
  )
}

export function ReceiptThumb({ src, alt }: { src: string | null | undefined; alt: string }) {
  if (src) return <img className="h-9 w-9 shrink-0 rounded-lg border border-line object-cover" src={src} alt={alt} />
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[rgba(15,23,42,0.06)] bg-canvas text-muted" aria-hidden="true">
      <Receipt className="h-4 w-4" />
    </span>
  )
}

export function utilColor(utilization: number): string {
  if (utilization >= 80) return '#EF4444'
  if (utilization >= 50) return '#F59E0B'
  return '#2563EB'
}

export function statusTone(active: boolean, utilization: number): 'income' | 'brand' | 'warning' | 'muted' {
  if (!active) return 'muted'
  if (utilization >= 80) return 'warning'
  return 'brand'
}

export function InvoiceBadges({ invoice }: { invoice: Invoice }) {
  const { t } = useTranslation()
  const status = invoiceStatus(invoice)
  return (
    <span className="inline-flex max-w-full flex-wrap items-center justify-end gap-1">
      {isZikui(invoice) ? <Badge tone="expense">{t('invoice.zikui')}</Badge> : null}
      <Badge tone={status === 'paid' ? 'income' : status === 'overdue' ? 'expense' : 'warning'}>{t(`invoice.status.${status}`)}</Badge>
    </span>
  )
}

export function ExpenseBadges({ expense }: { expense: Expense }) {
  const { t } = useTranslation()
  if (!isExpenseRefund(expense)) return null
  return (
    <span className="inline-flex max-w-full flex-wrap items-center justify-end gap-1">
      <Badge tone="income">{t('expense.refund')}</Badge>
    </span>
  )
}
