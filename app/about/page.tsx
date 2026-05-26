import Link from "next/link";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Award, Users, Truck, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex gap-2 mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">
              <Home className="h-4 w-4" />
            </Link>
          </Button>
          <span className="text-muted-foreground">/</span>
          <span className="text-foreground font-medium">Nosotros</span>
        </div>
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight mb-6">
            Sobre{" "}
            <span className="font-serif italic text-accent">ShopyJay</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Desde 2020, somos una tienda online comprometida con productos de
            calidad. Combinamos diseño, atención al detalle y un servicio
            cercano para crear experiencias que definen tu estilo.
          </p>
        </div>

        {/* Story Section */}
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
          <div>
            <h2 className="text-3xl font-bold mb-6">Nuestra historia</h2>
            <div className="space-y-4 text-muted-foreground">
              <p>
                ShopyJay nació de la pasión por ofrecer productos cuidadosamente
                seleccionados, con un estándar alto de calidad y un toque
                personal. Empezamos con la idea de hacer las cosas distintas.
              </p>
              <p>
                Comenzamos en un pequeño taller en Bogotá, diseñando y
                produciendo gorras artesanalmente. Cada pieza era única, cada
                detalle cuidadosamente pensado. La respuesta fue inmediata: la
                gente quería calidad, originalidad y estilo.
              </p>
              <p>
                Hoy, ShopyJay es reconocida por su compromiso con la excelencia,
                la innovación y la satisfacción del cliente. Seguimos siendo una
                empresa cercana, con alcance nacional.
              </p>
            </div>
          </div>
          <div className="relative">
            <img
              src="/modern-cap-store-interior-with-urban-design.jpg"
              alt="Interior de tienda ShopyJay"
              className="rounded-lg shadow-lg w-full"
            />
          </div>
        </div>

        {/* Values Section */}
        <div className="mb-20">
          <h2 className="text-3xl font-bold text-center mb-12">
            Nuestros valores
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <Award className="h-12 w-12 text-accent mx-auto" />
                <h3 className="text-xl font-semibold">Calidad Premium</h3>
                <p className="text-muted-foreground">
                  Utilizamos solo los mejores materiales y técnicas de
                  confección para garantizar durabilidad y comodidad.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <Users className="h-12 w-12 text-accent mx-auto" />
                <h3 className="text-xl font-semibold">Diseño Único</h3>
                <p className="text-muted-foreground">
                  Cada diseño es original, creado por nuestro equipo de artistas
                  inspirados en la cultura urbana colombiana.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <Truck className="h-12 w-12 text-accent mx-auto" />
                <h3 className="text-xl font-semibold">Envío Rápido</h3>
                <p className="text-muted-foreground">
                  Procesamos y enviamos tu pedido en menos de 24 horas, para que
                  recibas tu gorra lo antes posible.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <Shield className="h-12 w-12 text-accent mx-auto" />
                <h3 className="text-xl font-semibold">Garantía Total</h3>
                <p className="text-muted-foreground">
                  Ofrecemos garantía completa en todos nuestros productos y un
                  servicio al cliente excepcional.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Team Section */}
        <div className="mb-20">
          <h2 className="text-3xl font-bold text-center mb-12">
            Nuestro equipo
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <img
                  src="/professional-young-man.png"
                  alt="Carlos Rodríguez"
                  className="w-32 h-32 rounded-full mx-auto object-cover"
                />
                <div>
                  <h3 className="text-xl font-semibold">Carlos Rodríguez</h3>
                  <p className="text-accent">Co-fundador & CEO</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Visionario del diseño urbano y estrategia de marca.
                    Apasionado por crear productos que inspiren.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <img
                  src="/professional-young-man-portrait-designer.jpg"
                  alt="Miguel Rodríguez"
                  className="w-32 h-32 rounded-full mx-auto object-cover"
                />
                <div>
                  <h3 className="text-xl font-semibold">Miguel Rodríguez</h3>
                  <p className="text-accent">Co-fundador & Director Creativo</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Artista y diseñador gráfico. Responsable de la identidad
                    visual de ShopyJay.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <img
                  src="/professional-woman-portrait-manager.jpg"
                  alt="Ana García"
                  className="w-32 h-32 rounded-full mx-auto object-cover"
                />
                <div>
                  <h3 className="text-xl font-semibold">Ana García</h3>
                  <p className="text-accent">Gerente de Operaciones</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Experta en logística y atención al cliente. Garantiza que
                    cada pedido sea perfecto.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Stats Section */}
        <div className="bg-muted/30 rounded-lg p-12">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-accent mb-2">50K+</div>
              <div className="text-muted-foreground">Clientes satisfechos</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-accent mb-2">200+</div>
              <div className="text-muted-foreground">Diseños únicos</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-accent mb-2">4.9</div>
              <div className="text-muted-foreground">Calificación promedio</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-accent mb-2">24h</div>
              <div className="text-muted-foreground">Tiempo de envío</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
