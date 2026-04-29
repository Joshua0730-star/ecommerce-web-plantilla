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
}

export function ProductImage({
  src,
  alt,
  fill = true,
  className,
  sizes,
  priority = false,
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
        className="object-cover"
        onError={(e) => {
          const target = e.target as HTMLImageElement
          target.style.display = "none"
          target.parentElement!.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-muted"><span class='text-muted-foreground text-sm'>Imagen no disponible</span></div>`
        }}
      />
    </div>
  )
}

export { getSupabaseImageUrl }