import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { isRtl } from './motion'

export function SwipeRow({
  children,
  actions,
  onOpen,
}: {
  children: ReactNode
  actions: { key: string; label: string; tone: 'income' | 'expense'; onClick: () => void }[]
  onOpen: () => void
}) {
  const startX = useRef(0)
  const startY = useRef(0)
  const dragging = useRef(false)
  const [offset, setOffset] = useState(0)
  const width = Math.min(168, actions.length * 84)

  const close = () => setOffset(0)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    startX.current = event.clientX
    startY.current = event.clientY
    dragging.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const dx = event.clientX - startX.current
    const dy = event.clientY - startY.current
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) return
    if (Math.abs(dx) > 8) dragging.current = true
    const rtl = isRtl()
    const reveal = rtl ? dx : -dx
    const next = Math.max(0, Math.min(width, reveal + (offset && !dragging.current ? offset : 0)))
    if (dragging.current) setOffset(Math.max(0, Math.min(width, reveal)))
    else if (offset) setOffset(next)
  }

  const onPointerUp = () => {
    if (!dragging.current) {
      if (offset) close()
      else onOpen()
      return
    }
    setOffset((current) => (current > width * 0.4 ? width : 0))
  }

  const rtl = isRtl()

  return (
    <div className="relative overflow-hidden">
      <div className={cn('absolute inset-y-0 flex', rtl ? 'start-0' : 'end-0')}>
        {actions.map((action) => (
          <button
            key={action.key}
            type="button"
            className={cn('w-[84px] text-sm font-semibold text-white', action.tone === 'income' ? 'bg-income' : 'bg-expense')}
            onClick={() => { close(); action.onClick() }}
          >
            {action.label}
          </button>
        ))}
      </div>
      <div
        className="relative bg-white transition-transform duration-200 ease-out"
        style={{ transform: `translateX(${rtl ? offset : -offset}px)`, touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={close}
      >
        {children}
      </div>
    </div>
  )
}
