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

  if (items.length === 0) return null;

  return (
    <NavigationMenuComponent viewport={false} className="hidden lg:flex">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Colecciones</NavigationMenuTrigger>
          <NavigationMenuContent className="p-0">
            <div className="grid grid-cols-2 gap-0 w-[400px]">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={`/collections?category=${encodeURIComponent(item.title)}`}
                  className="flex flex-col gap-1 p-4 hover:bg-muted transition-colors"
                >
                  <span className="text-sm font-semibold text-foreground">
                    {item.title}
                  </span>
                  <span className="text-xs text-muted-foreground line-clamp-2">
                    {item.description}
                  </span>
                </Link>
              ))}
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuLink asChild className="text-sm font-medium px-4 py-2">
            <Link href="/about">Nosotros</Link>
          </NavigationMenuLink>
        </NavigationMenuItem>

        <NavigationMenuItem>
          <NavigationMenuLink asChild className="text-sm font-medium px-4 py-2">
            <Link href="/contact">Contacto</Link>
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenuComponent>
  );
}
