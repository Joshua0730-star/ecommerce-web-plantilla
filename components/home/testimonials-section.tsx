import { Star, Quote } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface Testimonial {
  id: string
  name: string
  username: string
  avatar: string
  rating: number
  content: string
  product: string
}

const testimonials: Testimonial[] = [
  {
    id: "1",
    name: "Carlos Mendoza",
    username: "@carlosmendoza",
    avatar: "/young-man-profile.png",
    rating: 5,
    content:
      "La calidad es increíble. Llevo usando mi snapback de Cap's Bro por 6 meses y sigue como nueva. El diseño es único y siempre recibo cumplidos.",
    product: "Snapback Premium Black",
  },
  {
    id: "2",
    name: "Ana Rodríguez",
    username: "@anarodriguez",
    avatar: "/young-woman-profile.png",
    rating: 5,
    content:
      "Perfecta para mi estilo casual. La dad hat es súper cómoda y el color beige combina con todo. Definitivamente voy a comprar más.",
    product: "Dad Hat Vintage Beige",
  },
  {
    id: "3",
    name: "Miguel Torres",
    username: "@migueltorres",
    avatar: "/bearded-man-profile.png",
    rating: 5,
    content:
      "El servicio al cliente es excepcional. Mi pedido llegó súper rápido y la gorra superó mis expectativas. 100% recomendado.",
    product: "Trucker Mesh White",
  },
  {
    id: "4",
    name: "Sofia Herrera",
    username: "@sofiaherrera",
    avatar: "/young-woman-with-curly-hair-profile-photo.jpg",
    rating: 5,
    content:
      "Me encanta la edición limitada que compré. Es exactamente lo que buscaba para completar mi look streetwear. Calidad premium.",
    product: "Bucket Hat Streetwear",
  },
]

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <Card className="h-full border-border/50">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-4 w-4 ${
                i < testimonial.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"
              }`}
            />
          ))}
        </div>

        <div className="relative">
          <Quote className="absolute -top-2 -left-2 h-6 w-6 text-muted-foreground/30" />
          <p className="text-muted-foreground leading-relaxed pl-4">{testimonial.content}</p>
        </div>

        <div className="flex items-center gap-3 pt-4 border-t border-border/50">
          <Avatar className="h-10 w-10">
            <AvatarImage src={testimonial.avatar || "/placeholder.svg"} alt={testimonial.name} />
            <AvatarFallback>
              {testimonial.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-foreground">{testimonial.name}</div>
            <div className="text-sm text-muted-foreground">{testimonial.username}</div>
          </div>
        </div>

        <div className="text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
          Compró: {testimonial.product}
        </div>
      </CardContent>
    </Card>
  )
}

export function TestimonialsSection() {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center space-y-4 mb-12">
          <h2 className="text-4xl lg:text-5xl font-bold tracking-tight">
            Lo que dicen nuestros <span className="font-serif italic text-accent">clientes</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Miles de personas ya confían en la calidad y estilo de Cap's Bro
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {testimonials.map((testimonial) => (
            <TestimonialCard key={testimonial.id} testimonial={testimonial} />
          ))}
        </div>

        <div className="text-center mt-12">
          <div className="inline-flex items-center gap-2 text-muted-foreground">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
            <span className="font-medium">4.9/5</span>
            <span>•</span>
            <span>Basado en 1,247+ reseñas</span>
          </div>
        </div>
      </div>
    </section>
  )
}
