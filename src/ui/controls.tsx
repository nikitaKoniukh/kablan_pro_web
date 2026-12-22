import * as Switch from '@radix-ui/react-switch'
import { cn } from '../lib/cn'
import { presentMoney } from './primitives'

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  className,
  scroll = false,
}: {
  value: T
  onChange: (value: T) => void
  options: { id: T; label: string }[]
  className?: string
  scroll?: boolean
}) {
  return (
    <div className={cn('flex bg-[#EEF1F6] p-1', scroll ? 'flex-wrap gap-1 rounded-[22px]' : 'rounded-full', className)} role="tablist">
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(
              'min-h-11 rounded-full px-3 py-2 text-sm whitespace-nowrap transition duration-200 active:scale-[0.98]',
              scroll ? 'shrink-0' : 'min-w-0 flex-1',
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
    <div className="mt-3 flex items-center justify-between gap-1 overflow-x-auto rounded-2xl bg-[#F3F5F8] p-1">
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            className={cn(
              'min-h-11 shrink-0 flex-1 rounded-xl px-2 py-2 text-xs font-semibold tracking-wide whitespace-nowrap transition duration-200 active:scale-[0.98]',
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
      <div className="mt-0.5 truncate text-sm font-semibold tabular-nums">{presentMoney(value)}</div>
      <div dir="ltr" className={cn('mt-1 inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', positive ? 'bg-white/18 text-white' : 'bg-black/15 text-white')} style={{ unicodeBidi: 'isolate' }}>
        {delta}
      </div>
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <Switch.Root
        checked={checked}
        onCheckedChange={onChange}
        className="relative h-7 w-12 shrink-0 rounded-full bg-[#D9DEE7] data-[state=checked]:bg-brand"
      >
        <Switch.Thumb className="block h-6 w-6 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px] rtl:data-[state=checked]:-translate-x-[22px] rtl:translate-x-[-2px]" />
      </Switch.Root>
    </label>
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
