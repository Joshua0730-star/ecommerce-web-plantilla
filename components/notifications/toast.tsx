"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { CheckCircle, XCircle, AlertTriangle, Info, X, ShoppingBag } from "lucide-react"
import { cn } from "@/lib/utils"

type ToastType = "success" | "error" | "warning" | "info"

interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
  actionUrl?: string
  actionLabel?: string
  duration?: number
}

let toastListeners: ((toast: Toast) => void)[] = []

function generateToastId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function toast(type: ToastType, title: string, message?: string, duration = 6000) {
  const newToast: Toast = {
    id: generateToastId(),
    type,
    title,
    message,
    duration,
  }
  toastListeners.forEach((listener) => listener(newToast))
}

export function toastWithAction(
  type: ToastType,
  title: string,
  actionUrl: string,
  actionLabel: string,
  message?: string,
  duration = 6000
) {
  const newToast: Toast = {
    id: generateToastId(),
    type,
    title,
    message,
    actionUrl,
    actionLabel,
    duration,
  }
  toastListeners.forEach((listener) => listener(newToast))
}

export function toastSuccess(title: string, message?: string) {
  toast("success", title, message)
}

export function toastError(title: string, message?: string) {
  toast("error", title, message)
}

export function toastWarning(title: string, message?: string) {
  toast("warning", title, message)
}

export function toastInfo(title: string, message?: string) {
  toast("info", title, message)
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const listener = (newToast: Toast) => {
      setToasts((prev) => [...prev, newToast])
    }
    toastListeners.push(listener)
    return () => {
      toastListeners = toastListeners.filter((l) => l !== listener)
    }
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-20 right-4 z-[100] space-y-3 max-w-sm w-full pr-4">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onRemove={removeToast} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true)
      setTimeout(() => onRemove(toast.id), 300)
    }, toast.duration)

    return () => clearTimeout(timer)
  }, [toast.id, toast.duration, onRemove])

  const handleClose = () => {
    setIsExiting(true)
    setTimeout(() => onRemove(toast.id), 300)
  }

  const config = {
    success: {
      icon: <CheckCircle className="h-5 w-5 text-green-600" />,
      bg: "bg-green-50",
      border: "border-green-200",
      title: "text-green-900",
      message: "text-green-700",
    },
    error: {
      icon: <XCircle className="h-5 w-5 text-red-600" />,
      bg: "bg-red-50",
      border: "border-red-200",
      title: "text-red-900",
      message: "text-red-700",
    },
    warning: {
      icon: <AlertTriangle className="h-5 w-5 text-yellow-600" />,
      bg: "bg-yellow-50",
      border: "border-yellow-200",
      title: "text-yellow-900",
      message: "text-yellow-700",
    },
    info: {
      icon: <Info className="h-5 w-5 text-blue-600" />,
      bg: "bg-blue-50",
      border: "border-blue-200",
      title: "text-blue-900",
      message: "text-blue-700",
    },
  }

  const { icon, bg, border, title, message } = config[toast.type]

  return (
    <div
      className={cn(
        "w-full border rounded-lg p-4 shadow-xl transition-all duration-300 transform",
        bg,
        border,
        isExiting ? "translate-x-full opacity-0" : "translate-x-0 opacity-100",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">{icon}</div>
        <div className="flex-1 min-w-0">
          <h4 className={cn("font-semibold text-sm", title)}>{toast.title}</h4>
          {toast.message && <p className={cn("text-sm mt-1", message)}>{toast.message}</p>}
          {toast.actionUrl && toast.actionLabel && (
            <Link
              href={toast.actionUrl}
              className={cn("inline-block mt-2 text-sm font-medium underline hover:no-underline", title)}
            >
              {toast.actionLabel}
            </Link>
          )}
        </div>
        <button
          onClick={handleClose}
          className="flex-shrink-0 opacity-50 hover:opacity-100 transition-opacity"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}