import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { instrument } from "@/lib/logger";
import { parseCursor, encodeCursor } from "./pagination.service";

const PRODUCT_CACHE_TTL = 300;

export interface ProductFilters {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  colors?: string[];
  sizes?: string[];
  isActive?: boolean;
  isBestseller?: boolean;
  isNew?: boolean;
  isLimited?: boolean;
}

export interface ProductListParams {
  cursor?: string;
  limit?: number;
  filters?: ProductFilters;
  sortBy?: "price_asc" | "price_desc" | "newest" | "name";
}

export const productService = {
  async getProducts(params: ProductListParams = {}) {
    const inst = instrument("productService.getProducts");
    try {
      const { cursor, limit = 20, filters = {}, sortBy = "newest" } = params;

      const orderBy = getSortOrder(sortBy);
      const prismaCursor = cursor ? parseCursor(cursor) : undefined;

      const where = buildWhereClause(filters);

      const products = await prisma.product.findMany({
        where,
        cursor: prismaCursor ? { id: prismaCursor } : undefined,
        skip: prismaCursor ? 1 : 0,
        take: limit + 1,
        orderBy,
        include: {
          inventory: {
            select: {
              quantity: true,
              reserved: true,
            },
          },
          images: {
            select: {
              id: true,
              url: true,
              alt: true,
              sortOrder: true,
            },
            orderBy: { sortOrder: "asc" },
            take: 1,
          },
          _count: {
            select: {
              reviews: true,
              wishlists: true,
            },
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          sku: true,
          category: true,
          isActive: true,
          isBestseller: true,
          isNew: true,
          isLimited: true,
          inventory: true,
          images: true,
          _count: true,
          createdAt: true,
        },
      });

      const hasMore = products.length > limit;
      const data = hasMore ? products.slice(0, -1) : products;
      const nextCursor = hasMore && data.length > 0 ? encodeCursor(data[data.length - 1].id) : null;

      return inst.success({ data, nextCursor, hasMore });
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async getProductBySlug(slug: string) {
    const inst = instrument("productService.getProductBySlug", { slug });
    try {
      const cacheKey = `product:${slug}`;
      const cached = await redis.get(cacheKey);

      if (cached) {
        return inst.success(JSON.parse(cached));
      }

      const product = await prisma.product.findUnique({
        where: { slug },
        include: {
          inventory: true,
          images: {
            orderBy: { sortOrder: "asc" },
          },
          reviews: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
          _count: {
            select: {
              reviews: true,
              wishlists: true,
              orderItems: true,
            },
          },
        },
      });

      if (product) {
        await redis.setex(cacheKey, PRODUCT_CACHE_TTL, JSON.stringify(product));
      }

      return inst.success(product);
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async getFeaturedProducts(limit: number = 6) {
    const inst = instrument("productService.getFeaturedProducts");
    try {
      const cacheKey = `featured-products:${limit}`;
      const cached = await redis.get(cacheKey);

      if (cached) {
        return inst.success(JSON.parse(cached));
      }

      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          isBestseller: true,
        },
        include: {
          inventory: {
            select: { quantity: true },
          },
          images: {
            take: 1,
            orderBy: { sortOrder: "asc" },
          },
        },
        take: limit,
        orderBy: { createdAt: "desc" },
      });

      await redis.setex(cacheKey, 1800, JSON.stringify(products));
      return inst.success(products);
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async getTrendingProducts(limit: number = 6) {
    const inst = instrument("productService.getTrendingProducts");
    try {
      const cacheKey = `trending-products:${limit}`;
      const cached = await redis.get(cacheKey);

      if (cached) {
        return inst.success(JSON.parse(cached));
      }

      const products = await prisma.product.findMany({
        where: {
          isActive: true,
          isNew: true,
        },
        include: {
          inventory: {
            select: { quantity: true },
          },
          images: {
            take: 1,
            orderBy: { sortOrder: "asc" },
          },
          _count: {
            select: { orderItems: true },
          },
        },
        take: limit,
        orderBy: { createdAt: "desc" },
      });

      await redis.setex(cacheKey, 1800, JSON.stringify(products));
      return inst.success(products);
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async getProductsByCategory(category: string, params: ProductListParams = {}) {
    return this.getProducts({
      ...params,
      filters: { ...params.filters, category },
    });
  },

  async searchProducts(query: string, params: ProductListParams = {}) {
    return this.getProducts({
      ...params,
      filters: {
        ...params.filters,
        search: query,
      },
    });
  },

  async getCategories() {
    const inst = instrument("productService.getCategories");
    try {
      const cacheKey = "product-categories";
      const cached = await redis.get(cacheKey);

      if (cached) {
        return inst.success(JSON.parse(cached));
      }

      const categories = await prisma.product.groupBy({
        by: ["category"],
        where: { isActive: true },
        _count: true,
        orderBy: { _count: { id: "desc" } },
      });

      const result = categories.map((c) => ({
        name: c.category,
        count: c._count,
      }));

      await redis.setex(cacheKey, 86400, JSON.stringify(result));
      return inst.success(result);
    } catch (error) {
      return inst.error(error as Error);
    }
  },

  async getFilters() {
    const inst = instrument("productService.getFilters");
    try {
      const cacheKey = "product-filters";
      const cached = await redis.get(cacheKey);

      if (cached) {
        return inst.success(JSON.parse(cached));
      }

      const [categories, priceRange, colors, sizes] = await Promise.all([
        prisma.product.groupBy({
          by: ["category"],
          where: { isActive: true },
          _count: true,
        }),
        prisma.product.aggregate({
          where: { isActive: true },
          _min: { price: true },
          _max: { price: true },
        }),
        prisma.product.findMany({
          where: { isActive: true },
          select: { colors: true },
        }),
        prisma.product.findMany({
          where: { isActive: true },
          select: { sizes: true },
        }),
      ]);

      const uniqueColors = [...new Set(colors.flatMap((c) => c.colors || []))];
      const uniqueSizes = [...new Set(sizes.flatMap((s) => s.sizes || []))];

      const result = {
        categories: categories.map((c) => ({ name: c.category, count: c._count })),
        priceRange: {
          min: priceRange._min.price ?? 0,
          max: priceRange._max.price ?? 1000,
        },
        colors: uniqueColors,
        sizes: uniqueSizes,
      };

      await redis.setex(cacheKey, 86400, JSON.stringify(result));
      return inst.success(result);
    } catch (error) {
      return inst.error(error as Error);
    }
  },
};

function getSortOrder(sortBy: ProductListParams["sortBy"]) {
  switch (sortBy) {
    case "price_asc":
      return { price: "asc" as const };
    case "price_desc":
      return { price: "desc" as const };
    case "name":
      return { name: "asc" as const };
    case "newest":
    default:
      return { createdAt: "desc" as const };
  }
}

function buildWhereClause(filters: ProductFilters) {
  const where: any = { isActive: filters.isActive !== false ? true : undefined };

  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
      { sku: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  if (filters.category) {
    where.category = filters.category;
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {
      ...(filters.minPrice !== undefined && { gte: filters.minPrice }),
      ...(filters.maxPrice !== undefined && { lte: filters.maxPrice }),
    };
  }

  if (filters.colors && filters.colors.length > 0) {
    where.colors = { hasSome: filters.colors };
  }

  if (filters.sizes && filters.sizes.length > 0) {
    where.sizes = { hasSome: filters.sizes };
  }

  if (filters.isBestseller) {
    where.isBestseller = true;
  }

  if (filters.isNew) {
    where.isNew = true;
  }

  if (filters.isLimited) {
    where.isLimited = true;
  }

  return where;
}