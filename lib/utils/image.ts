interface ImageItem {
  id: string
  url: string
  alt?: string | null
  isMain?: boolean
  sortOrder?: number
}

export function getMainImage(images: ImageItem[] | undefined): ImageItem | undefined {
  if (!images || images.length === 0) return undefined
  return images.find((img) => img.isMain) ?? images[0]
}

export function getMainImageUrl(images: ImageItem[] | string[] | undefined): string | null {
  if (!images || images.length === 0) return null
  if (typeof images[0] === "string") return (images as string[])[0] ?? null
  const main = getMainImage(images as ImageItem[])
  return main?.url ?? null
}

export function sortImages(images: ImageItem[] | undefined): ImageItem[] {
  if (!images) return []
  return [...images].sort((a, b) => {
    if (a.isMain && !b.isMain) return -1
    if (!a.isMain && b.isMain) return 1
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  })
}
