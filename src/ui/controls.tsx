import { cn } from '../lib/cn'

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (value: T) => void
  options: { id: T; label: string }[]
  className?: string
}) {
  return (
    <div className={cn('flex rounded-full bg-[#EEF1F6] p-1', className)} role="tablist">
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(
              'min-w-0 flex-1 rounded-full px-3 py-2 text-sm transition duration-200 active:scale-[0.98]',
              active ? 'bg-white font-semibold text-ink shadow-[0_1px_3px_rgba(15,23,42,0.08)]' : 'text-muted',
            )}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function PeriodPicker<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (value: T) => void
  options: { id: T; label: string }[]
}) {
  return (
    <div className="mt-3 flex items-center justify-between gap-1 rounded-2xl bg-[#F3F5F8] p-1">
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            className={cn(
              'flex-1 rounded-xl px-2 py-1.5 text-xs font-semibold tracking-wide transition duration-200 active:scale-[0.98]',
              active ? 'bg-white text-brand shadow-[0_1px_3px_rgba(15,23,42,0.08)]' : 'text-muted',
            )}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function TrendPill({ label, value, delta, positive }: { label: string; value: string; delta: string; positive: boolean }) {
  return (
    <div className="min-w-0 flex-1 rounded-2xl bg-white/14 px-3 py-2.5 text-white backdrop-blur-sm">
      <div className="text-[11px] text-white/75">{label}</div>
      <div className="mt-0.5 truncate text-sm font-semibold tabular-nums">{value}</div>
      <div className={cn('mt-1 inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', positive ? 'bg-white/18 text-white' : 'bg-black/15 text-white')}>
        {delta}
      </div>
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-2xl bg-[#E8ECF2]', className)} />
}

export function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-28" />
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
    </div>
  )
}
