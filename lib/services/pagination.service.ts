import { Prisma } from '@prisma/client';

export interface CursorPaginationParams {
  cursor?: string;
  limit?: number;
}

export interface CursorPaginationResult<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface OffsetPaginationParams {
  skip?: number;
  take?: number;
}

export interface OffsetPaginationResult<T> {
  data: T[];
  pagination: {
    skip: number;
    take: number;
    total: number;
    pages: number;
    page: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export const paginationService = {
  async cursorPaginate<T>(
    model: any,
    options: {
      where?: Prisma.ProductWhereInput;
      cursor?: string;
      limit?: number;
      orderBy?: Prisma.ProductOrderByWithRelationInput;
      select?: any;
      include?: any;
    }
  ): Promise<CursorPaginationResult<T>> {
    const limit = Math.min(options.limit || 20, 100);

    const items = await model.findMany({
      where: options.where,
      cursor: options.cursor ? { id: options.cursor } : undefined,
      skip: options.cursor ? 1 : 0,
      take: limit + 1,
      orderBy: options.orderBy || { createdAt: 'desc' },
      select: options.select,
      include: options.include,
    });

    const hasMore = items.length > limit;
    const data = hasMore ? items.slice(0, -1) : items;
    const nextCursor = hasMore && data.length > 0 ? data[data.length - 1].id : null;

    return { data, nextCursor, hasMore };
  },

  async offsetPaginate<T>(
    model: any,
    options: {
      where?: any;
      skip?: number;
      take?: number;
      orderBy?: any;
      select?: any;
      include?: any;
    }
  ): Promise<OffsetPaginationResult<T>> {
    const skip = options.skip || 0;
    const take = Math.min(options.take || 20, 100);

    const [data, total] = await Promise.all([
      model.findMany({
        where: options.where,
        skip,
        take,
        orderBy: options.orderBy || { createdAt: 'desc' },
        select: options.select,
        include: options.include,
      }),
      model.count({ where: options.where }),
    ]);

    const pages = Math.ceil(total / take);
    const page = Math.floor(skip / take) + 1;

    return {
      data,
      pagination: {
        skip,
        take,
        total,
        pages,
        page,
        hasNextPage: page < pages,
        hasPrevPage: page > 1,
      },
    };
  },
};

export function parseCursor(cursor?: string): string | undefined {
  if (!cursor) return undefined;
  try {
    return Buffer.from(cursor, 'base64').toString('utf-8');
  } catch {
    return cursor;
  }
}

export function encodeCursor(id: string): string {
  return Buffer.from(id).toString('base64');
}