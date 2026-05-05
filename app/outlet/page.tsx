import { Header } from "@/components/header/header"
import { Clock } from "lucide-react"

export default function OutletPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-20">
        <div className="flex flex-col items-center justify-center text-center space-y-6">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center">
            <Clock className="h-12 w-12 text-muted-foreground" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">
            Outlet <span className="font-serif italic text-accent">Cap's Bro</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-md">
            ¡Estamos preparando las mejores ofertas para ti! Muy pronto podrás encontrar descuentos increíbles.
          </p>
          <div className="inline-flex items-center gap-2 bg-accent/10 text-accent px-4 py-2 rounded-full text-sm font-medium">
            ¡Próximamente!
          </div>
        </div>
      </div>
    </div>
  )
}