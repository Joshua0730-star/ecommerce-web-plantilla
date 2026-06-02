import {
  Star,
  Truck,
  Shield,
  RotateCcw,
  ShoppingBag,
  Heart,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductPriceDisplay } from "./product-display";
import { StockIndicator } from "./product-display";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { getMainImageUrl } from "@/lib/utils/image";
import type { ProductBasic } from "@/types";

export interface ProductDetail extends ProductBasic {
  rating?: number;
  reviews?: number;
  description?: string | null;
  features?: string[];
  materials?: string[];
  careInstructions?: string[];
}

interface ProductInfoProps {
  product: ProductDetail;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onAddToCart: () => void;
}

export function ProductInfo({
  product,
  selectedColor,
  selectedSize,
  quantity,
  onQuantityChange,
  onAddToCart,
}: ProductInfoProps) {
  const canAddToCart = product.stock > 0;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {product.isNew && (
            <Badge
              variant="default"
              className="bg-accent text-accent-foreground"
            >
              Nuevo
            </Badge>
          )}
          {product.isLimited && (
            <Badge variant="destructive">Edición Limitada</Badge>
          )}
        </div>

        <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>

        {product.rating && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < Math.floor(product.rating || 0)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-muted-foreground"
                  }`}
                />
              ))}
              <span className="text-sm font-medium ml-1">{product.rating}</span>
            </div>
          </div>
        )}
      </div>

      <ProductPriceDisplay
        price={product.price}
        originalPrice={product.originalPrice ?? undefined}
        size="lg"
      />

      <Separator />

      <StockIndicator stock={product.stock} />

      <div className="space-y-3">
        <label className="text-base font-medium">Cantidad</label>
        <div className="flex items-center gap-3">
          <div className="flex items-center border border-border rounded-lg">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="h-10 w-10 p-0"
              aria-label="Decrease quantity"
            >
              <span aria-hidden="true">-</span>
            </Button>
            <span className="w-12 text-center font-medium" aria-live="polite">
              {quantity}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                onQuantityChange(Math.min(product.stock, quantity + 1))
              }
              disabled={quantity >= product.stock}
              className="h-10 w-10 p-0"
              aria-label="Increase quantity"
            >
              <span aria-hidden="true">+</span>
            </Button>
          </div>
          <span className="text-sm text-muted-foreground">
            Máximo {product.stock} unidades
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={onAddToCart}
          disabled={!canAddToCart}
        >
          <ShoppingBag className="mr-2 h-5 w-5" />
          {!canAddToCart ? "Selecciona opciones" : "Agregar al carrito"}
        </Button>

        <div className="flex gap-3">
          <WishlistButton
            productId={product.id}
            productSlug={product.slug}
            productName={product.name}
            productPrice={product.price}
            productImage={getMainImageUrl(product.images) ?? undefined}
            className="flex-1"
            size="lg"
          />

          <Button type="button" variant="outline" size="lg">
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <ProductBenefits />

      <ProductTabs
        description={product.description || ""}
        features={product.features || []}
        materials={product.materials || []}
        careInstructions={product.careInstructions || []}
      />
    </div>
  );
}

function ProductBenefits() {
  return (
    <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
      <div className="flex items-center gap-3">
        <Truck className="h-5 w-5 text-accent" />
        <div>
          <div className="font-medium">Envío gratis</div>
          <div className="text-sm text-muted-foreground">
            En compras superiores a $50.000
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Shield className="h-5 w-5 text-accent" />
        <div>
          <div className="font-medium">Garantía de calidad</div>
          <div className="text-sm text-muted-foreground">
            30 días de garantía
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <RotateCcw className="h-5 w-5 text-accent" />
        <div>
          <div className="font-medium">Devoluciones fáciles</div>
          <div className="text-sm text-muted-foreground">
            15 días para cambios
          </div>
        </div>
      </div>
    </div>
  );
}

interface ProductTabsProps {
  description: string;
  features: string[];
  materials: string[];
  careInstructions: string[];
}

function ProductTabs({
  description,
  features,
  materials,
  careInstructions,
}: ProductTabsProps) {
  return (
    <Tabs defaultValue="description" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="description">Descripción</TabsTrigger>
        <TabsTrigger value="features">Características</TabsTrigger>
        <TabsTrigger value="care">Cuidados</TabsTrigger>
      </TabsList>

      <TabsContent value="description" className="space-y-4 mt-6">
        <p className="text-muted-foreground leading-relaxed">{description}</p>
      </TabsContent>

      <TabsContent value="features" className="space-y-4 mt-6">
        <ul className="space-y-2">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0" />
              <span className="text-muted-foreground">{feature}</span>
            </li>
          ))}
        </ul>

        {materials.length > 0 && (
          <div className="mt-6">
            <h4 className="font-medium mb-3">Materiales:</h4>
            <ul className="space-y-1">
              {materials.map((material, index) => (
                <li key={index} className="text-sm text-muted-foreground">
                  • {material}
                </li>
              ))}
            </ul>
          </div>
        )}
      </TabsContent>

      <TabsContent value="care" className="space-y-4 mt-6">
        <ul className="space-y-2">
          {careInstructions.map((instruction, index) => (
            <li key={index} className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0" />
              <span className="text-muted-foreground">{instruction}</span>
            </li>
          ))}
        </ul>
      </TabsContent>
    </Tabs>
  );
}
