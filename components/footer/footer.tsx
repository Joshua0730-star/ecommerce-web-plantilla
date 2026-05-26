import Link from "next/link";
import {
  Instagram,
  Facebook,
  Twitter,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Footer() {
  return (
    <footer className="bg-neutral-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer Content */}
        <div className="py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Brand Section */}
          <div className="space-y-4">
            <h3 className="text-2xl font-bold">ShopyJay</h3>
            <p className="text-neutral-400 leading-relaxed">
              Productos exclusivos de alta calidad para un estilo único. Diseños
              cuidados que definen tu personalidad.
            </p>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="text-neutral-400 hover:text-white"
              >
                <a
                  href="https://instagram.com/shopyjay"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <Instagram size={20} />
                </a>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="text-neutral-400 hover:text-white"
              >
                <a
                  href="https://facebook.com/shopyjay"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                >
                  <Facebook size={20} />
                </a>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="text-neutral-400 hover:text-white"
              >
                <a
                  href="https://twitter.com/shopyjay"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Twitter"
                >
                  <Twitter size={20} />
                </a>
              </Button>
            </div>
          </div>

          {/* Customer Service */}
          <div className="space-y-4">
            <h4 className="font-semibold text-lg">Atención al Cliente</h4>
            <nav className="space-y-2">
              <Link
                href="/help"
                className="block text-neutral-400 hover:text-white transition-colors"
              >
                Centro de Ayuda
              </Link>
              <Link
                href="/shipping"
                className="block text-neutral-400 hover:text-white transition-colors"
              >
                Envíos y Devoluciones
              </Link>
              <Link
                href="/size-guide"
                className="block text-neutral-400 hover:text-white transition-colors"
              >
                Guía de Tallas
              </Link>
              <Link
                href="/contact"
                className="block text-neutral-400 hover:text-white transition-colors"
              >
                Contacto
              </Link>
            </nav>
          </div>

          {/* Newsletter */}
          <div className="space-y-4">
            <h4 className="font-semibold text-lg">Newsletter</h4>
            <p className="text-neutral-400 text-sm">
              Suscríbete para recibir ofertas exclusivas y novedades.
            </p>
            <div className="space-y-3">
              <Input
                type="email"
                placeholder="Tu email"
                className="bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500"
              />
              <Button className="w-full bg-white text-neutral-900 hover:bg-neutral-100">
                Suscribirse
              </Button>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="py-6 border-t border-neutral-800">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-neutral-400">
            <div className="flex items-center gap-2">
              <Mail size={16} />
              <span>contacto@shopyjay.com</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone size={16} />
              <span>+57 300 000 0000</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin size={16} />
              <span>Bogotá, Colombia</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="py-6 border-t border-neutral-800 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-neutral-400">
          <p>&copy; 2025 ShopyJay. Todos los derechos reservados.</p>
          <div className="flex gap-6">
            <Link
              href="/privacy"
              className="hover:text-white transition-colors"
            >
              Política de Privacidad
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Términos de Servicio
            </Link>
            <Link
              href="/cookies"
              className="hover:text-white transition-colors"
            >
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
