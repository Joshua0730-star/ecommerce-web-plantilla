"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

const mobileMenuItems = [
  {
    title: "Colecciones",
    items: [
      { title: "Snapback", href: "/collections/snapback" },
      { title: "Dad Hat", href: "/collections/dad-hat" },
      { title: "Trucker", href: "/collections/trucker" },
      { title: "Fitted", href: "/collections/fitted" },
      { title: "Bucket Hat", href: "/collections/bucket" },
      { title: "Beanie", href: "/collections/beanie" },
    ],
  },
  {
    title: "Exclusivas",
    disabled: true,
    items: [
      { title: "Edición Limitada", href: "/exclusives/limited-edition" },
      { title: "Colaboraciones", href: "/exclusives/collaborations" },
      { title: "Personalizadas", href: "/exclusives/custom" },
    ],
  },
  {
    title: "Outlet",
    disabled: true,
    items: [
      { title: "Ofertas", href: "/outlet/deals" },
      { title: "Últimas Piezas", href: "/outlet/last-pieces" },
    ],
  },
];

export function MobileMenu() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="lg:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Abrir menú</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 p-0" closeButton={false}>
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <span className="text-lg font-semibold">Menú</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <nav className="space-y-2">
              {mobileMenuItems.map((section) => (
                <Collapsible key={section.title} defaultOpen={section.items && !section.disabled}>
                  <CollapsibleTrigger className={cn(
                    "flex items-center justify-between w-full p-3 text-left font-medium hover:bg-muted rounded-lg transition-colors",
                    section.disabled && "opacity-50 cursor-not-allowed"
                  )}>
                    {section.title}
                    {!section.disabled && <ChevronDown className="h-4 w-4 transition-transform data-[state=open]:rotate-180" />}
                  </CollapsibleTrigger>
                  {!section.disabled ? (
                    <CollapsibleContent className="space-y-1 mt-1">
                      {section.items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          className="block p-3 pl-6 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-lg transition-colors"
                        >
                          {item.title}
                        </Link>
                      ))}
                    </CollapsibleContent>
                  ) : (
                    <CollapsibleContent className="mt-1">
                      <div className="p-3 pl-6 text-sm text-muted-foreground italic">
                        ¡Próximamente!
                      </div>
                    </CollapsibleContent>
                  )}
                </Collapsible>
              ))}

              <Link
                href="/about"
                onClick={() => setIsOpen(false)}
                className="block p-3 font-medium hover:bg-muted rounded-lg transition-colors"
              >
                Nosotros
              </Link>
              <Link
                href="/contact"
                onClick={() => setIsOpen(false)}
                className="block p-3 font-medium hover:bg-muted rounded-lg transition-colors"
              >
                Contacto
              </Link>
            </nav>
          </div>

          <div className="p-6 border-t border-border">
            <div className="space-y-3">
              <Button className="w-full" onClick={() => setIsOpen(false)}>
                Mi Cuenta
              </Button>
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => setIsOpen(false)}
              >
                Ayuda
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
