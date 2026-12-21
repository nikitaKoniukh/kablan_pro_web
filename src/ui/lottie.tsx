import { Lottie } from 'lottie-react'
import { Check } from 'lucide-react'
import emptyState from '../assets/lottie/empty-state.json'
import receiptScan from '../assets/lottie/receipt-scan.json'
import successCheck from '../assets/lottie/success-check.json'
import { cn } from '../lib/cn'
import { usePrefersReducedMotion } from './motion'

type Anim = 'scan' | 'success' | 'empty'

const SRC = {
  scan: receiptScan,
  success: successCheck,
  empty: emptyState,
} as const

export function MotionAnim({ kind, className, loop }: { kind: Anim; className?: string; loop?: boolean }) {
  const reduced = usePrefersReducedMotion()
  if (reduced) {
    if (kind === 'success') {
      return (
        <span className={cn('grid h-16 w-16 place-items-center rounded-full bg-income text-white', className)} aria-hidden="true">
          <Check className="h-8 w-8" />
        </span>
      )
    }
    return <span className={cn('block rounded-2xl bg-brand-soft', className)} aria-hidden="true" />
  }
  return (
    <Lottie
      src={SRC[kind]}
      autoplay
      loop={loop ?? kind !== 'success'}
      className={cn('pointer-events-none', className)}
    />
  )
}
