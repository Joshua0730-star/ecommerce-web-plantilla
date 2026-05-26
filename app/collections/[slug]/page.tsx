import { redirect } from "next/navigation"

const categorySlugToName: Record<string, string> = {
  "snapback": "Snapback",
  "dad-hat": "Dad Hat",
  "trucker": "Trucker",
  "fitted": "Fitted",
  "bucket-hat": "Bucket Hat",
  "beanie": "Beanie",
  "5-panel": "5 Panel",
  "camp": "Camp",
  "gorras": "Gorras",
}

export default async function CollectionSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const categoryName = categorySlugToName[slug] || slug
  redirect(`/collections?category=${encodeURIComponent(categoryName)}`)
}
