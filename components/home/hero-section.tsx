"use client";

import Image from "next/image";
import { ArrowRight, Star } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function HeroSection() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden premium-gradient">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fillRule='evenodd'%3E%3Cg fill='%23000000' fillOpacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <Badge variant="secondary" className="w-fit">
                <Star className="w-3 h-3 mr-1 fill-current" />
                Colección Exclusiva 2024
              </Badge>

              <h1 className="text-5xl lg:text-7xl font-bold tracking-tight text-gradient">
                Estilo que
                <br />
                <span className="font-serif italic">define</span>
                <br />
                tu personalidad
              </h1>

              <p className="text-xl text-muted-foreground max-w-lg leading-relaxed">
                Descubre gorras premium diseñadas para quienes no se conforman
                con lo ordinario. Cada pieza cuenta una historia única de
                calidad y estilo urbano.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/collections">
                <Button size="lg" className="group">
                  Explorar Colección
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/about">
                <Button variant="outline" size="lg">
                  Conócenos
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-8 pt-8 border-t border-border/50">
              <div>
                <div className="text-2xl font-bold">500+</div>
                <div className="text-sm text-muted-foreground">
                  Diseños únicos
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold">10K+</div>
                <div className="text-sm text-muted-foreground">
                  Clientes satisfechos
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold">4.9</div>
                <div className="text-sm text-muted-foreground">
                  Rating promedio
                </div>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          <div className="relative">
            <div className="relative aspect-square max-w-lg mx-auto">
              <div className="absolute inset-0 bg-gradient-to-br from-accent/20 to-transparent rounded-full blur-3xl" />
              <Image
                src="/premium-black-snapback-cap-floating-with-dramatic-.jpg"
                alt="Producto premium ShopyJay"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="relative z-10 w-full h-full object-cover rounded-2xl product-shadow hover-lift"
              />

              {/* Floating Elements */}
              <div className="absolute -top-4 -right-4 bg-card border border-border rounded-lg p-3 product-shadow">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-medium">En stock</span>
                </div>
              </div>

              <div className="absolute -bottom-4 -left-4 bg-card border border-border rounded-lg p-3 product-shadow">
                <div className="text-sm">
                  <div className="font-medium">Envío gratis</div>
                  <div className="text-muted-foreground">24-48h</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
