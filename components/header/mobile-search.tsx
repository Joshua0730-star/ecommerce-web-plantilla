"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { SearchBar } from "./search-bar"

export function MobileSearch() {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Buscar productos" className="md:hidden">
          <Search className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="top" className="h-auto pt-12 pb-6">
        <SheetTitle className="sr-only">Buscar productos</SheetTitle>
        <div className="container mx-auto px-2" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <SearchBar />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
