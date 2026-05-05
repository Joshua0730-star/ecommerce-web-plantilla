import Image from "next/image"
import { cn } from "@/lib/utils"
import { getSupabaseImageUrl } from "@/lib/image-utils"

interface ProductImageProps {
  src: string
  alt: string
  fill?: boolean
  className?: string
  sizes?: string
  priority?: boolean
  objectFit?: "cover" | "contain" | "fill" | "none" | "scale-down"
}

export function ProductImage({
  src,
  alt,
  fill = true,
  className,
  sizes,
  priority = false,
  objectFit = "cover",
}: ProductImageProps) {
  if (!src) {
    return (
      <div className={cn("bg-muted flex items-center justify-center", className)}>
        <span className="text-muted-foreground text-sm">Sin imagen</span>
      </div>
    )
  }

  const imageUrl = getSupabaseImageUrl(src)

  return (
    <div className={cn("relative bg-muted overflow-hidden", className)}>
      <Image
        src={imageUrl}
        alt={alt}
        fill={fill}
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", objectFit !== "cover" && `object-${objectFit}`)}
        quality={85}
        onError={(e) => {
          const target = e.target as HTMLImageElement
          target.style.display = "none"
          target.parentElement!.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-muted"><span class='text-muted-foreground text-sm'>Imagen no disponible</span></div>`
        }}
      />
    </div>
  )
}

export function ProductCardImage({
  src,
  alt,
  className,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  priority = false,
}: {
  src: string
  alt: string
  className?: string
  sizes?: string
  priority?: boolean
}) {
  const imageUrl = getSupabaseImageUrl(src)

  return (
    <Image
      src={imageUrl}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn("object-cover transition-transform duration-500 group-hover:scale-105", className)}
      quality={85}
    />
  )
}

export { getSupabaseImageUrl }