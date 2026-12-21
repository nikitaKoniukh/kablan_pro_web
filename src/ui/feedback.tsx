import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { MotionAnim } from './lottie'

type ToastState = { id: number; message: string; undoLabel?: string; onUndo?: () => void } | null
type CreateKind = 'expense' | 'scan' | 'invoice' | 'project' | null

interface Feedback {
  toast: ToastState
  showSuccess: (message: string) => void
  showUndo: (message: string, undoLabel: string, onUndo: () => void) => void
  clearToast: () => void
  createKind: CreateKind
  requestCreate: (kind: Exclude<CreateKind, null>) => void
  consumeCreate: () => void
}

const FeedbackContext = createContext<Feedback | null>(null)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null)
  const [createKind, setCreateKind] = useState<CreateKind>(null)

  const showSuccess = useCallback((message: string) => {
    setToast({ id: Date.now(), message })
    window.setTimeout(() => setToast((current) => (current?.message === message ? null : current)), 2400)
  }, [])

  const showUndo = useCallback((message: string, undoLabel: string, onUndo: () => void) => {
    setToast({ id: Date.now(), message, undoLabel, onUndo })
    window.setTimeout(() => setToast((current) => (current?.message === message ? null : current)), 4200)
  }, [])

  const value = useMemo<Feedback>(() => ({
    toast,
    showSuccess,
    showUndo,
    clearToast: () => setToast(null),
    createKind,
    requestCreate: (kind) => setCreateKind(kind),
    consumeCreate: () => setCreateKind(null),
  }), [toast, showSuccess, showUndo, createKind])

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>
}

export function useFeedback(): Feedback {
  const value = useContext(FeedbackContext)
  if (!value) throw new Error('Feedback missing')
  return value
}

export function SuccessToast() {
  const { toast, clearToast } = useFeedback()
  if (!toast) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex justify-center px-4">
      <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/60 bg-white/90 px-4 py-3 shadow-[0_12px_40px_rgba(15,23,42,0.12)] backdrop-blur-xl">
        <MotionAnim kind="success" loop={false} className="h-10 w-10" />
        <span className="text-sm font-semibold">{toast.message}</span>
        {toast.onUndo && toast.undoLabel ? (
          <button type="button" className="text-sm font-semibold text-brand" onClick={() => { toast.onUndo?.(); clearToast() }}>
            {toast.undoLabel}
          </button>
        ) : null}
      </div>
    </div>
  )
}
