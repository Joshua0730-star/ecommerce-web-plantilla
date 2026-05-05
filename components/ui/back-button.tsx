"use client"

import Link from "next/link"
import { ArrowLeft, Home } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BackButtonProps {
  href?: string
  label?: string
  showLabel?: boolean
}

export function BackButton({ href = "/", label = "Inicio", showLabel = true }: BackButtonProps) {
  return (
    <div className="flex gap-2">
      <Button variant="ghost" size="sm" asChild>
        <Link href={href}>
          <Home className="h-4 w-4" />
          {showLabel && <span className="ml-2">{label}</span>}
        </Link>
      </Button>
      <Button variant="ghost" size="sm" asChild>
        <Link href="/collections">
          <ArrowLeft className="h-4 w-4" />
          {showLabel && <span className="ml-2">Colecciones</span>}
        </Link>
      </Button>
    </div>
  )
}