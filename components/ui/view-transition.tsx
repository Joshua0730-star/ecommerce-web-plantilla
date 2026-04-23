"use client"

import { useRouter } from "next/navigation"
import { useState, useCallback, startTransition } from "react"

interface UseViewTransitionOptions {
  duration?: number
}

export function useViewTransition(options: UseViewTransitionOptions = {}) {
  const { duration = 300 } = options
  const router = useRouter()
  const [isTransitioning, setIsTransitioning] = useState(false)

  const push = useCallback(
    (href: string) => {
      setIsTransitioning(true)

      startTransition(() => {
        router.push(href)
      })

      setTimeout(() => {
        setIsTransitioning(false)
      }, duration)
    },
    [router, duration],
  )

  const replace = useCallback(
    (href: string) => {
      setIsTransitioning(true)

      startTransition(() => {
        router.replace(href)
      })

      setTimeout(() => {
        setIsTransitioning(false)
      }, duration)
    },
    [router, duration],
  )

  return {
    push,
    replace,
    isTransitioning,
  }
}

export function ViewTransition({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}