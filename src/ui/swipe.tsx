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
  const actionWidth = Math.max(96, ...actions.map((action) => Math.min(148, 16 + action.label.length * 8)))
  const width = actions.length * actionWidth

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
    if (dragging.current) setOffset(Math.max(0, Math.min(width, reveal)))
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
  const open = offset > 0

  return (
    <div className="relative isolate overflow-hidden">
      <div
        className={cn('absolute inset-y-0 end-0 flex', open ? 'visible' : 'invisible')}
        aria-hidden={!open}
      >
        {actions.map((action) => (
          <button
            key={action.key}
            type="button"
            className={cn(
              'flex min-h-11 items-center justify-center px-2 text-center text-xs font-semibold leading-tight text-white',
              action.tone === 'income' ? 'bg-income' : 'bg-expense',
            )}
            style={{ width: actionWidth }}
            onClick={() => { close(); action.onClick() }}
          >
            <span className="line-clamp-2">{action.label}</span>
          </button>
        ))}
      </div>
      <div
        className="relative z-10 bg-white transition-transform duration-200 ease-out"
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
