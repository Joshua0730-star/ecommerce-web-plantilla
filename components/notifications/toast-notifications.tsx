"use client"

import type React from "react"

import { useToasts } from "@/contexts/app-context"
import { useEffect, useState } from "react"
import { X, Check, AlertCircle, Info } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"

export function ToastNotifications() {
  const { toasts, removeToast } = useToasts()

  const getIcon = (type: string) => {
    switch (type) {
      case "success":
        return <Check size={20} />
      case "error":
        return <AlertCircle size={20} />
      case "warning":
        return <AlertCircle size={20} />
      case "info":
        return <Info size={20} />
      default:
        return <Info size={20} />
    }
  }

  const getStyles = (type: string) => {
    switch (type) {
      case "success":
        return "bg-green-50 border-green-200 text-green-800"
      case "error":
        return "bg-red-50 border-red-200 text-red-800"
      case "warning":
        return "bg-yellow-50 border-yellow-200 text-yellow-800"
      case "info":
        return "bg-blue-50 border-blue-200 text-blue-800"
      default:
        return "bg-blue-50 border-blue-200 text-blue-800"
    }
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onRemove={removeToast}
          icon={getIcon(toast.type)}
          styles={getStyles(toast.type)}
        />
      ))}
    </div>
  )
}

function ToastItem({
  toast,
  onRemove,
  icon,
  styles,
}: {
  toast: any
  onRemove: (id: string) => void
  icon: React.ReactNode
  styles: string
}) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    setIsVisible(true)

    const timer = setTimeout(() => {
      setIsVisible(false)
      setTimeout(() => onRemove(toast.id), 300)
    }, toast.duration || 6000)

    return () => clearTimeout(timer)
  }, [toast.id, toast.duration, onRemove])

  return (
    <div
      className={cn(
        "max-w-sm w-full border rounded-lg p-4 shadow-lg transition-all duration-300 transform",
        styles,
        isVisible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">{icon}</div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-sm">{toast.title}</h4>
          {toast.message && <p className="text-sm opacity-90 mt-1">{toast.message}</p>}
          {toast.actionUrl && toast.actionLabel && (
            <Link
              href={toast.actionUrl}
              className="inline-block mt-2 text-sm font-medium underline hover:no-underline"
            >
              {toast.actionLabel}
            </Link>
          )}
        </div>
        <button
          onClick={() => onRemove(toast.id)}
          className="flex-shrink-0 opacity-70 hover:opacity-100 transition-opacity"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
