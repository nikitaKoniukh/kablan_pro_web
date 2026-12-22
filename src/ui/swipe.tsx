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
  const actionWidth = Math.max(76, ...actions.map((action) => Math.min(148, 28 + action.label.length * 10)))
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

  const open = offset > 0

  return (
    <div className="group/swipe relative isolate flex select-none overflow-hidden" data-open={open ? '' : undefined}>
      <div
        className="relative z-10 min-w-0 select-none bg-white transition-[width] duration-200 ease-out"
        style={{ width: `calc(100% - ${offset}px)`, touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={close}
      >
        {children}
      </div>
      <div
        className={cn('flex shrink-0 overflow-hidden', open ? 'visible' : 'invisible')}
        style={{ width: offset }}
        aria-hidden={!open}
      >
        {actions.map((action) => (
          <button
            key={action.key}
            type="button"
            className={cn(
              'flex min-h-11 shrink-0 items-center justify-center px-2 text-center text-xs font-semibold leading-tight whitespace-nowrap text-white',
              action.tone === 'income' ? 'bg-income' : 'bg-expense',
            )}
            style={{ width: actionWidth }}
            onClick={() => { close(); action.onClick() }}
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  )
}
