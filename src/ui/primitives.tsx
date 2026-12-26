import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '../lib/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        default: 'bg-brand text-white hover:bg-blue-700',
        secondary: 'border border-line bg-white text-ink hover:bg-canvas',
        ghost: 'text-brand hover:bg-brand-soft',
        danger: 'text-expense hover:bg-expense-soft',
        icon: 'h-11 w-11 rounded-xl border border-line bg-white text-ink hover:bg-canvas',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-11 px-5',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), variant === 'icon' ? 'h-11 w-11 px-0' : null, className)} {...props} />
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-3xl border border-[rgba(15,23,42,0.06)] bg-white p-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)]', className)} {...props} />
}

export function Badge({ className, tone = 'brand', ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: 'brand' | 'income' | 'expense' | 'warning' | 'muted' }) {
  const tones = {
    brand: 'bg-brand-soft text-brand',
    income: 'bg-income-soft text-income',
    expense: 'bg-expense-soft text-expense',
    warning: 'bg-amber-50 text-amber-700',
    muted: 'bg-slate-100 text-muted',
  }
  return <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold', tones[tone], className)} {...props} />
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand', className)} {...props} />
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn('h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('min-h-24 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand', className)} {...props} />
}

export function ProgressBar({ value, color = '#2563EB' }: { value: number; color?: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
      <span className="block h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  )
}

export function presentMoney(value: string): string {
  if (!value.includes('₪')) return value
  const plain = value.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/₪/g, '').replace(/\s+/g, ' ').trim()
  const negative = plain.startsWith('-') || plain.startsWith('−')
  const amount = plain.replace(/^[-−]\s*/, '')
  return `${negative ? '-' : ''}${amount} ₪`
}

export function Money({ children, className, amount }: { children: ReactNode; className?: string; amount?: number }) {
  return <span className={cn('money', amount != null && amount < 0 ? 'text-expense' : null, className)}>{typeof children === 'string' ? presentMoney(children) : children}</span>
}
