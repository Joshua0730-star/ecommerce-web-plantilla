"use client";
import Link from "next/link";
import {
  NavigationMenu as NavigationMenuComponent,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";

interface CollectionItem {
  title: string;
  href: string;
  description: string;
}

export function NavigationMenu({
  collections = [],
}: {
  collections?: CollectionItem[];
}) {
  const items = collections.slice(0, 6);

  return (
    <NavigationMenuComponent className="hidden lg:flex">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Colecciones</NavigationMenuTrigger>
          <NavigationMenuContent>
            {items.length > 0 ? (
              <ul className="grid gap-2 p-4 sm:w-[400px] md:w-[500px] lg:w-[600px] grid-cols-2">
                {items.map((subItem) => (
                  <li key={subItem.href}>
                    <NavigationMenuLink asChild>
                      <Link
                        href={subItem.href}
                        className={cn(
                          "flex flex-col gap-1 select-none rounded-md p-3 hover:bg-accent hover:text-accent-foreground transition-colors",
                        )}
                      >
                        <span className="text-sm font-medium">
                          {subItem.title}
                        </span>
                        <span className="text-xs text-muted-foreground line-clamp-2">
                          {subItem.description}
                        </span>
                      </Link>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 text-sm text-muted-foreground">
                No hay colecciones disponibles
              </div>
            )}
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuLink
            asChild
            className="text-sm font-medium px-4 py-2 hover:text-foreground transition-colors"
          >
            <Link href="/about">Nosotros</Link>
          </NavigationMenuLink>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuLink
            asChild
            className="text-sm font-medium px-4 py-2 hover:text-foreground transition-colors"
          >
            <Link href="/contact">Contacto</Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenuComponent>
  );
}
