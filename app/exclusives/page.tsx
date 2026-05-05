import { Header } from "@/components/header/header"
import { Crown } from "lucide-react"

export default function ExclusivesPage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-20">
        <div className="flex flex-col items-center justify-center text-center space-y-6">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center">
            <Crown className="h-12 w-12 text-muted-foreground" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">
            Exclusivas <span className="font-serif italic text-accent">Cap's Bro</span>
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