"use client";

import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useTransition,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FilterSidebar } from "@/components/catalog/filter-sidebar";
import { ProductGrid } from "@/components/catalog/product-grid";
import {
  SortDropdown,
  type SortOption,
} from "@/components/catalog/sort-dropdown";
import { Button } from "@/components/ui/button";
import { Grid, List } from "lucide-react";
import type { FilterSectionData } from "@/components/catalog/filter-sidebar";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  originalPrice: number | null;
  currency: string;
  category: string | null;
  material: string | null;
  colors: string[];
  sizes: string[];
  isNew: boolean;
  isLimited: boolean;
  isBestseller: boolean;
  stock: number;
  image?: string;
  images: { id: string; url: string; alt: string | null; sortOrder: number }[];
};

type FiltersData = {
  filters: {
    category?: FilterSectionData;
    collection?: FilterSectionData;
    color?: FilterSectionData;
    size?: FilterSectionData;
  };
  metadata: {
    minPrice: number;
    maxPrice: number;
    totalProducts: number;
  };
};

interface CollectionsClientProps {
  initialProducts: Product[];
  initialFilters: FiltersData;
}

export function CollectionsClient({
  initialProducts,
  initialFilters,
}: CollectionsClientProps) {
  const [isPending, startTransition] = useTransition();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [total, setTotal] = useState(initialProducts.length);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilters, setSelectedFilters] = useState<
    Record<string, string[]>
  >({});
  const [priceRange, setPriceRange] = useState<[number, number]>([
    initialFilters.metadata.minPrice,
    initialFilters.metadata.maxPrice,
  ]);
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(initialProducts.length >= 20);

  const limit = 20;

  const searchParams = useSearchParams();

  useEffect(() => {
    const categoryParam = searchParams.get("category");
    if (categoryParam && initialFilters.filters.category) {
      const option = initialFilters.filters.category.options.find(
        (o) => o.label.toLowerCase() === categoryParam.toLowerCase(),
      );
      if (option) {
        setSelectedFilters((prev) => ({
          ...prev,
          category: [option.id],
        }));
      }
    }
  }, [searchParams, initialFilters.filters.category]);

  const fetchProducts = useCallback(
    async (reset = true) => {
      if (reset) {
        setLoading(true);
        setError(null);
      }

      try {
        const params = new URLSearchParams();
        params.set("limit", String(limit));

        if (!reset) {
          params.set("offset", String(products.length));
        }

        if (selectedFilters.collection?.length) {
          for (const flag of selectedFilters.collection) {
            if (
              flag === "isNew" ||
              flag === "isBestseller" ||
              flag === "isLimited"
            ) {
              params.set(flag, "true");
            }
          }
        }

        if (selectedFilters.category?.length) {
          const catId = selectedFilters.category[0];
          const catOption = initialFilters.filters.category?.options.find(
            (o) => o.id === catId,
          );
          params.set("category", catOption?.label ?? catId);
        }

        if (priceRange[0] > initialFilters.metadata.minPrice)
          params.set("minPrice", String(priceRange[0]));
        if (priceRange[1] < initialFilters.metadata.maxPrice)
          params.set("maxPrice", String(priceRange[1]));

        if (selectedFilters.color?.length) {
          for (const colorId of selectedFilters.color) {
            const opt = initialFilters.filters.color?.options.find(
              (o) => o.id === colorId,
            );
            params.append("color", opt?.label ?? colorId);
          }
        }

        if (selectedFilters.size?.length) {
          for (const sizeId of selectedFilters.size) {
            const opt = initialFilters.filters.size?.options.find(
              (o) => o.id === sizeId,
            );
            params.append("size", opt?.label ?? sizeId);
          }
        }

        if (sortBy !== "featured") params.set("sort", sortBy);

        const res = await fetch(`/api/products?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (!res.ok) throw new Error("Error fetching products");

        if (reset) {
          setProducts(data.products);
        } else {
          setProducts((prev) => [...prev, ...data.products]);
        }

        setTotal(data.total || data.products.length);
        setHasMore(data.products.length >= limit);
      } catch (err) {
        setError("Error al cargar productos");
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [selectedFilters, priceRange, sortBy, initialFilters.metadata],
  );

  useEffect(() => {
    fetchProducts(true);
  }, [selectedFilters, priceRange, sortBy]);

  const handleFilterChange = (
    sectionId: string,
    optionId: string,
    checked: boolean,
  ) => {
    startTransition(() => {
      setSelectedFilters((prev) => {
        const sectionFilters = prev[sectionId] || [];
        if (checked) {
          return { ...prev, [sectionId]: [optionId] };
        } else {
          return {
            ...prev,
            [sectionId]: sectionFilters.filter((id) => id !== optionId),
          };
        }
      });
    });
  };

  const handlePriceChange = (range: [number, number]) => {
    startTransition(() => {
      setPriceRange(range);
    });
  };

  const handleSortChange = (newSort: SortOption) => {
    startTransition(() => {
      setSortBy(newSort);
    });
  };

  const handleClearFilters = () => {
    startTransition(() => {
      setSelectedFilters({});
      setPriceRange([
        initialFilters.metadata.minPrice,
        initialFilters.metadata.maxPrice,
      ]);
    });
  };

  const handleLoadMore = () => {
    fetchProducts(false);
  };

  const sortedProducts = useMemo(() => {
    const sorted = [...products];
    switch (sortBy) {
      case "price-low-high":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price-high-low":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        sorted.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
        break;
      case "bestseller":
        sorted.sort(
          (a, b) => (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0),
        );
        break;
    }
    return sorted;
  }, [products, sortBy]);

  return (
    <div className="flex gap-4 lg:gap-8">
      <FilterSidebar
        selectedFilters={selectedFilters}
        onFilterChange={handleFilterChange}
        onPriceChange={handlePriceChange}
        onClearFilters={handleClearFilters}
        priceRange={priceRange}
        filters={initialFilters.filters}
        metadata={initialFilters.metadata}
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-4 sm:mb-6 p-2 sm:p-4 bg-card/50 rounded-lg border border-border/50">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs sm:text-sm text-muted-foreground truncate">
              {isPending ? "Cargando..." : `${sortedProducts.length} productos`}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden sm:flex items-center border border-border rounded-lg p-1">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-8 w-8 p-0"
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="h-8 w-8 p-0"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>

            <SortDropdown value={sortBy} onChange={handleSortChange} />
          </div>
        </div>

        <ProductGrid
          products={sortedProducts}
          loading={loading || isPending}
          error={error}
        />

        {sortedProducts.length > 0 && hasMore && !loading && (
          <div className="text-center mt-12">
            <Button variant="outline" size="lg" onClick={handleLoadMore}>
              Cargar más productos
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
