import { useEffect, useState } from 'react'

export type ToastType = 'success' | 'error' | 'warning'

export interface Toast {
  id: string
  message: string
  type: ToastType
  duration?: number
}

let toastQueue: Toast[] = []
let toastCallbacks: ((toasts: Toast[]) => void)[] = []

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    toastCallbacks.push(setToasts)
    return () => {
      toastCallbacks = toastCallbacks.filter((cb) => cb !== setToasts)
    }
  }, [])

  const show = (message: string, type: ToastType = 'success', duration = 3000) => {
    const id = `toast-${Date.now()}-${Math.random()}`
    const newToast: Toast = { id, message, type, duration }
    toastQueue = [...toastQueue, newToast]
    toastCallbacks.forEach((cb) => cb([...toastQueue]))

    if (duration > 0) {
      setTimeout(() => {
        toastQueue = toastQueue.filter((t) => t.id !== id)
        toastCallbacks.forEach((cb) => cb([...toastQueue]))
      }, duration)
    }

    return id
  }

  return { show, toasts }
}

export function emitToasts(toasts: Toast[]) {
  toastCallbacks.forEach((cb) => cb(toasts))
}
