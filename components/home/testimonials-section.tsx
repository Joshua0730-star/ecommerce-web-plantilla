"use client";

import { useState, useCallback, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Star, Quote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getSupabaseImageUrl } from "@/lib/image-utils";

interface Testimonial {
  id: string;
  name: string;
  username: string;
  avatar: string;
  rating: number;
  content: string;
  product: string;
}

const testimonials: Testimonial[] = [
  {
    id: "1",
    name: "Carlos Mendoza",
    username: "@carlosmendoza",
    avatar: "/young-man-profile.png",
    rating: 5,
    content:
      "La calidad es increíble. Llevo usando mi producto de ShopyJay por 6 meses y sigue como nuevo. El diseño es único y siempre recibo cumplidos.",
    product: "Snapback Premium Black",
  },
  {
    id: "2",
    name: "Ana Rodriguez",
    username: "@anarodriguez",
    avatar: "/young-woman-profile.png",
    rating: 5,
    content:
      "Perfecta para mi estilo casual. La dad hat es super comoda y el color beige combina con todo. Definitivamente voy a comprar mas.",
    product: "Dad Hat Vintage Beige",
  },
  {
    id: "3",
    name: "Miguel Torres",
    username: "@migueltorres",
    avatar: "/bearded-man-profile.png",
    rating: 5,
    content:
      "El servicio al cliente es excepcional. Mi pedido chegou super rapido y la gorra supero mis expectativas. 100 por ciento recomendado.",
    product: "Trucker Mesh White",
  },
  {
    id: "4",
    name: "Sofia Herrera",
    username: "@sofiaherrera",
    avatar: "/young-woman-with-curly-hair-profile-photo.jpg",
    rating: 5,
    content:
      "Me encanta la edicion limitada que compre. Es exactamente lo que buscaba para completar mi look streetwear. Calidad premium.",
    product: "Bucket Hat Streetwear",
  },
];

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <div className="flex-[0_0_100%] md:flex-[0_0_50%] lg:flex-[0_0_33.333%] px-3">
      <Card className="h-full border-border/50">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 ${
                  i < testimonial.rating
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-muted-foreground"
                }`}
              />
            ))}
          </div>

          <div className="relative">
            <Quote className="absolute -top-2 -left-2 h-6 w-6 text-muted-foreground/30" />
            <p className="text-muted-foreground leading-relaxed pl-4">
              {testimonial.content}
            </p>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-border/50">
            <Avatar className="h-10 w-10">
              <AvatarImage
                src={getSupabaseImageUrl(testimonial.avatar)}
                alt={testimonial.name}
              />
              <AvatarFallback>
                {testimonial.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-foreground">
                {testimonial.name}
              </div>
              <div className="text-sm text-muted-foreground">
                {testimonial.username}
              </div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
            Compro: {testimonial.product}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function TestimonialsSection() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    slidesToScroll: 1,
    dragFree: false,
  });

  useEffect(() => {
    if (!emblaApi) return;

    const timer = setInterval(() => {
      if (emblaApi.canScrollNext()) {
        emblaApi.scrollNext();
      } else {
        emblaApi.scrollTo(0, false);
      }
    }, 5000);

    return () => clearInterval(timer);
  }, [emblaApi]);

  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <h2 className="text-4xl lg:text-5xl font-bold tracking-tight">
            Lo que dicen nuestros{" "}
            <span className="font-serif italic text-accent">clientes</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Miles de personas ya confían en la calidad y estilo de ShopyJay
          </p>
        </div>

        <div className="relative">
          <div className="absolute left-0 top-0 bottom-0 w-12 md:w-20 bg-gradient-to-r from-background via-background/90 to-transparent pointer-events-none z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-12 md:w-20 bg-gradient-to-l from-background via-background/90 to-transparent pointer-events-none z-10" />

          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {testimonials.map((testimonial) => (
                <TestimonialCard
                  key={testimonial.id}
                  testimonial={testimonial}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="text-center mt-12">
          <div className="inline-flex items-center gap-2 text-muted-foreground">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className="h-4 w-4 fill-yellow-400 text-yellow-400"
                />
              ))}
            </div>
            <span className="font-medium">4.9/5</span>
            <span>-</span>
            <span>Basado en 1,247 reseñas</span>
          </div>
        </div>
      </div>
    </section>
  );
}
