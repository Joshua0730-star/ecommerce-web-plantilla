"use client"

import Link from "next/link"
import { ArrowLeft, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header/header"

export default function ExclusivesPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-2 mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <Home className="h-4 w-4" />
            </Link>
          </Button>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-medium">Exclusivas</span>
        </div>

        <div className="flex flex-col items-center justify-center text-center space-y-6 py-20">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center">
            <svg className="h-12 w-12 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight">
            Exclusivas <span className="font-serif italic text-accent">Cap&apos;s Bro</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-md">
            ¡Próximamente podrás encontrar ediciones limitadas, colaboraciones exclusivas y gorras personalizadas!
          </p>
          <div className="inline-flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-full text-sm font-medium">
            ¡Próximamente!
          </div>
        </div>
      </div>
    </div>
  )
}