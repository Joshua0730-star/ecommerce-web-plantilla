"use client"

import dynamic from "next/dynamic"

const ToastNotifications = dynamic(
  () => import("@/components/notifications/toast-notifications").then(mod => ({ default: mod.ToastNotifications })),
  { ssr: false }
)

const ProductComparison = dynamic(
  () => import("@/components/product/product-comparison").then(mod => ({ default: mod.ProductComparison })),
  { ssr: false }
)

export function GlobalComponents() {
  return (
    <>
      <ToastNotifications />
      <ProductComparison />
    </>
  )
}
