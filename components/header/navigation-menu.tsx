"use client"
import Link from "next/link"
import {
  NavigationMenu as NavigationMenuComponent,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { cn } from "@/lib/utils"

const navigationItems = [
  {
    title: "Colecciones",
    href: "/collections",
    items: [
      {
        title: "Snapback",
        href: "/collections/snapback",
        description: "Gorras ajustables con visera plana y estilo urbano",
      },
      {
        title: "Dad Hat",
        href: "/collections/dad-hat",
        description: "Gorras casuales con visera curva y ajuste cómodo",
      },
      {
        title: "Trucker",
        href: "/collections/trucker",
        description: "Gorras de malla transpirable con diseño vintage",
      },
      {
        title: "Fitted",
        href: "/collections/fitted",
        description: "Gorras de ajuste perfecto sin correa trasera",
      },
      {
        title: "Bucket Hat",
        href: "/collections/bucket",
        description: "Sombreros de ala ancha para protección solar",
      },
      {
        title: "Beanie",
        href: "/collections/beanie",
        description: "Gorros de punto para clima frío",
      },
    ],
  },
  {
    title: "Exclusivas",
    href: "/exclusives",
    items: [
      {
        title: "Edición Limitada",
        href: "/exclusives/limited-edition",
        description: "Piezas únicas con producción limitada",
      },
      {
        title: "Colaboraciones",
        href: "/exclusives/collaborations",
        description: "Diseños especiales con artistas y marcas",
      },
      {
        title: "Personalizadas",
        href: "/exclusives/custom",
        description: "Crea tu gorra única con nuestro diseñador",
      },
    ],
  },
  {
    title: "Outlet",
    href: "/outlet",
    items: [
      {
        title: "Ofertas",
        href: "/outlet/deals",
        description: "Descuentos especiales en productos seleccionados",
      },
      {
        title: "Últimas Piezas",
        href: "/outlet/last-pieces",
        description: "Últimas unidades con precios especiales",
      },
    ],
  },
]

export function NavigationMenu() {
  return (
    <NavigationMenuComponent className="hidden lg:flex">
      <NavigationMenuList>
        {navigationItems.map((item) => (
          <NavigationMenuItem key={item.title}>
            <NavigationMenuTrigger className="text-sm font-medium">{item.title}</NavigationMenuTrigger>
            <NavigationMenuContent>
              <div className="grid w-[600px] grid-cols-2 gap-3 p-6">
                {item.items.map((subItem) => (
                  <NavigationMenuLink key={subItem.title} asChild>
                    <Link
                      href={subItem.href}
                      className={cn(
                        "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
                      )}
                    >
                      <div className="text-sm font-medium leading-none">{subItem.title}</div>
                      <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">{subItem.description}</p>
                    </Link>
                  </NavigationMenuLink>
                ))}
              </div>
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}

        <NavigationMenuItem>
          <Link href="/about" legacyBehavior passHref>
            <NavigationMenuLink className="text-sm font-medium px-4 py-2 hover:text-accent transition-colors">
              Nosotros
            </NavigationMenuLink>
          </Link>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <Link href="/contact" legacyBehavior passHref>
            <NavigationMenuLink className="text-sm font-medium px-4 py-2 hover:text-accent transition-colors">
              Contacto
            </NavigationMenuLink>
          </Link>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenuComponent>
  )
}
