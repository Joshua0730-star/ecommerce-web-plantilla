import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        {/* Breadcrumb skeleton */}
        <Skeleton className="h-5 w-32 mb-6" />

        {/* Title skeleton */}
        <div className="mb-8 space-y-3">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-64" />
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar skeleton */}
          <div className="lg:col-span-1">
            <div className="border rounded-lg p-6 space-y-4">
              <Skeleton className="h-10 w-full rounded-lg" />
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          </div>

          {/* Content skeleton */}
          <div className="lg:col-span-3 space-y-8">
            <div className="border rounded-lg p-6 space-y-6">
              <Skeleton className="h-8 w-48" />
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-40" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-48" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-36" />
                </div>
              </div>
              <Skeleton className="h-10 w-40" />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="border rounded-lg p-6 text-center space-y-3">
                <Skeleton className="h-8 w-8 mx-auto" />
                <Skeleton className="h-5 w-24 mx-auto" />
                <Skeleton className="h-9 w-28 mx-auto" />
              </div>
              <div className="border rounded-lg p-6 text-center space-y-3">
                <Skeleton className="h-8 w-8 mx-auto" />
                <Skeleton className="h-5 w-20 mx-auto" />
                <Skeleton className="h-9 w-28 mx-auto" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
