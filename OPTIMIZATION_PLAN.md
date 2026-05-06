# CAP-BROS Optimization Plan

## Overview

This document outlines the systematic optimization plan for CAP-BROS e-commerce platform, addressing performance, security, scalability, and observability issues identified in the codebase audit.

**Date:** 2026-04-27
**Status:** Planning Complete - Ready for Implementation
**Estimated Total Time:** 18-24 hours

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Phase 1: Database & Query Optimization](#phase-1-database--query-optimization)
3. [Phase 2: Caching & Performance](#phase-2-caching--performance)
4. [Phase 3: Async Processing & Queues](#phase-3-async-processing--queues)
5. [Phase 4: Security Enhancements](#phase-4-security-enhancements)
6. [Phase 5: Observability & Monitoring](#phase-5-observability--monitoring)
7. [Phase 6: Advanced Features](#phase-6-advanced-features)
8. [Implementation Order](#implementation-order)
9. [Testing Strategy](#testing-strategy)

---

## Executive Summary

### Current State Assessment

| Area | Current Status | Health |
|------|----------------|--------|
| Database | PostgreSQL with Prisma | 🟡 Needs indexes |
| Caching | Upstash Redis | 🟢 Good |
| Auth | JWT with refresh tokens | 🟢 Good |
| Rate Limiting | Upstash Ratelimit | 🟢 Good |
| Job Queues | None | 🔴 Missing |
| Logging | console.error only | 🔴 Missing |
| Monitoring | None | 🔴 Missing |

### Expected Improvements

| Metric | Before | After |
|--------|--------|-------|
| Product listing queries | 800ms+ | <100ms |
| Checkout response time | 3-8s | <500ms |
| Memory usage (product list) | 5-10MB | <500KB |
| Session security | Token valid after logout | Instant revocation |
| Observability | None | Full structured logging |

---

## Phase 1: Database & Query Optimization

### 1.1 Additional Database Indexes

**File:** `prisma/migrations/add_performance_indexes.sql`

```sql
-- Full-text search indexes
CREATE INDEX idx_product_name_gin ON "Product" USING GIN (to_tsvector('english', name));
CREATE INDEX idx_product_description_gin ON "Product" USING GIN (to_tsvector('english', description));

-- Composite indexes for filtered searches
CREATE INDEX idx_product_category_price ON "Product"("category", price) WHERE "isActive" = true;
CREATE INDEX idx_product_search_active ON "Product"(slug, "isActive") WHERE "isActive" = true;

-- Inventory optimization
CREATE INDEX idx_inventory_low_stock ON "Inventory"("productId", quantity) WHERE quantity < "reorderLevel";

-- Cart cleanup
CREATE INDEX idx_cart_items_product ON "CartItem"("productId");

-- Order analytics
CREATE INDEX idx_order_status_date ON "Order"("status", "placedAt");

-- Audit log retention
CREATE INDEX idx_audit_created ON "AuditLog"("createdAt");

-- Update statistics
ANALYZE "Product";
ANALYZE "Cart";
ANALYZE "CartItem";
ANALYZE "Order";
ANALYZE "Inventory";
```

### 1.2 Fix N+1 Queries in Product Service

**File:** `lib/services/product.service.ts` (new file)

Replace current product queries with eager loading:

```typescript
// Key pattern: use include for related data
const products = await prisma.product.findMany({
  where: { isActive: true, ...filters },
  include: {
    inventory: { select: { quantity: true, reserved: true } },
    images: { take: 1, orderBy: { sortOrder: 'asc' } },
    _count: { select: { reviews: true, wishlists: true } }
  },
  select: {
    id: true, name: true, slug: true, price: true, sku: true,
    category: true, isActive: true, isBestseller: true, isNew: true,
    inventory: true, images: true, _count: true
  }
});
```

### 1.3 Cursor-Based Pagination

**File:** `lib/services/pagination.service.ts` (new file)

Implement efficient pagination that scales:

```typescript
interface CursorResult<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

async getCursorPaginated(params) {
  const items = await model.findMany({
    ...params,
    take: params.limit + 1, // Fetch one extra to check hasMore
  });
  const hasMore = items.length > params.limit;
  return {
    data: hasMore ? items.slice(0, -1) : items,
    nextCursor: hasMore ? items[items.length - 2].id : null,
    hasMore
  };
}
```

---

## Phase 2: Caching & Performance

### 2.1 ISR Caching Configuration

**Files:** Product pages

```typescript
// app/products/page.tsx
export const revalidate = 60; // Revalidate every 60 seconds

// app/products/[slug]/page.tsx
export const revalidate = 300; // Less frequent for detail pages
```

### 2.2 Redis Cache Layer Enhancement

**File:** `lib/cache/enhanced.ts` (new file)

```typescript
interface CacheConfig {
  products: { ttl: 3600; prefix: 'prod' };
  featured: { ttl: 1800; prefix: 'feat' };
  filters: { ttl: 86400; prefix: 'filt' };
}

async function cachedOrFetch<T>(key: string, fetch: () => Promise<T>, ttl: number) {
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached) as T;

  const data = await fetch();
  await redis.setex(key, ttl, JSON.stringify(data));
  return data;
}
```

---

## Phase 3: Async Processing & Queues

### 3.1 BullMQ Setup

**Installation:**
```bash
npm install bullmq ioredis
```

**File:** `lib/queue/index.ts`

```typescript
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';

const connection = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null
});

// Order processing queue
export const orderQueue = new Queue('orders', { connection });

// Email queue
export const emailQueue = new Queue('emails', { connection });

// Analytics queue
export const analyticsQueue = new Queue('analytics', { connection });
```

### 3.2 Order Processing Worker

**File:** `lib/queue/workers/order.worker.ts`

```typescript
import { Worker } from 'bullmq';
import { sendOrderConfirmationEmail } from '@/lib/email';
import { trackAnalytics } from '@/lib/analytics';
import { syncInventoryAudit } from '@/lib/inventory';

export const orderWorker = new Worker('orders', async (job) => {
  const { orderId, userId, email } = job.data;

  await Promise.allSettled([
    sendOrderConfirmationEmail({ email, orderId }),
    trackAnalytics('order_completed', { orderId, userId }),
    syncInventoryAudit(orderId)
  ]);

  return { success: true, orderId };
}, { connection, concurrency: 5 });
```

### 3.3 Checkout Refactor

**File:** `app/api/orders/create/route.ts`

```typescript
// BEFORE: Synchronous blocking operations
await sendEmail();
await updateInventory();
await createAuditLog();
await trackAnalytics();

// AFTER: Queue for background processing
await enqueueOrderProcessing({ orderId, userId, email });

// Immediate response
return NextResponse.json({ orderId, status: 'PROCESSING' });
```

---

## Phase 4: Security Enhancements

### 4.1 Token Blacklist

**File:** `lib/auth/blacklist.ts`

```typescript
export async function blacklistToken(token: string) {
  const decoded = jwt.decode(token);
  const ttl = decoded.exp - Math.floor(Date.now() / 1000);

  if (ttl > 0) {
    await redis.setex(`blacklist:${token}`, ttl, '1');
  }
}

export async function isBlacklisted(token: string) {
  return await redis.exists(`blacklist:${token}`);
}
```

**Integration in auth.ts:**
```typescript
// In verifyToken function
if (await isBlacklisted(token)) {
  throw new Error('Token has been revoked');
}
```

### 4.2 Enhanced Rate Limiting

**File:** `lib/rate-limit/enhanced.ts`

```typescript
// Different limits for different operations
const limits = {
  auth: { limit: 10, window: 60 },      // 10/min for login
  read: { limit: 100, window: 60 },     // 100/min for reads
  write: { limit: 20, window: 60 },     // 20/min for writes
  checkout: { limit: 5, window: 60 }    // 5/min for checkout
};
```

---

## Phase 5: Observability & Monitoring

### 5.1 Structured Logging with Pino

**Installation:**
```bash
npm install pino pino-pretty
```

**File:** `lib/logger.ts`

```typescript
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development'
    ? { target: 'pino-pretty', options: { colorize: true } }
    : undefined,
  base: { service: 'cap-bros', env: process.env.NODE_ENV }
});

export function logOperation(op: string, metadata?: Record<string, any>) {
  return {
    start: () => {
      const t0 = performance.now();
      return {
        success: <T>(result: T) => {
          logger.info({ op, duration: performance.now() - t0, metadata }, `${op} completed`);
          return result;
        },
        error: (err: Error) => {
          logger.error({ op, duration: performance.now() - t0, metadata, error: err.message }, `${op} failed`);
          throw err;
        }
      };
    }
  };
}
```

### 5.2 Sentry Integration

**Installation:**
```bash
npm install @sentry/nextjs
```

**Configuration:**
```typescript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.1,
  replaysSessionSampleRate: 0.1
});
```

---

## Phase 6: Advanced Features

### 6.1 Inventory Reservation System

**File:** `lib/inventory/reservation.ts`

```typescript
// Reserve inventory during checkout
async function reserveInventory(items: CartItem[], orderId: string) {
  return prisma.$transaction(async (tx) => {
    for (const item of items) {
      const inventory = await tx.inventory.update({
        where: { productId: item.productId },
        data: { reserved: { increment: item.quantity } }
      });

      if (inventory.quantity - inventory.reserved < 0) {
        throw new Error(`Insufficient inventory for ${item.productId}`);
      }
    }

    await tx.auditLog.create({
      data: { action: 'INVENTORY_RESERVED', metadata: { orderId, items } }
    });
  }, { isolationLevel: 'Serializable' });
}
```

### 6.2 Abandoned Cart Detection

**File:** `lib/jobs/abandoned-cart.ts`

```typescript
import { Queue, CronRepeatOption } from 'bullmq';

// Scheduled job to detect abandoned carts
export function scheduleAbandonedCartCheck() {
  const worker = new Worker('abandoned-carts', async () => {
    const abandonedCarts = await getCartsLastActivityBefore(24 * 60 * 60); // 24h

    for (const cart of abandonedCarts) {
      await sendAbandonedCartEmail(cart.user.email, cart);
      await markCartAbandoned(cart.id);
    }
  });

  // Run every hour
  worker.addCronJob('abandoned-cart-check', '0 * * * *');
  worker.run();
}
```

---

## Implementation Order

### Week 1: Foundation (8-10 hours)

| Order | Task | Time | Dependencies |
|-------|------|------|--------------|
| 1.1 | Install dependencies (BullMQ, Pino) | 15 min | None |
| 1.2 | Add database indexes | 30 min | None |
| 1.3 | Fix N+1 queries in product service | 2 hours | 1.1 |
| 1.4 | Implement pagination service | 1 hour | 1.3 |
| 1.5 | Add ISR caching to product pages | 1 hour | None |
| 1.6 | Enhance Redis caching | 1 hour | None |

### Week 2: Async & Security (6-8 hours)

| Order | Task | Time | Dependencies |
|-------|------|------|--------------|
| 2.1 | Setup BullMQ queue infrastructure | 2 hours | 1.1 |
| 2.2 | Implement order worker | 2 hours | 2.1 |
| 2.3 | Refactor checkout to use queue | 2 hours | 2.2 |
| 2.4 | Implement token blacklist | 1 hour | None |
| 2.5 | Enhance rate limiting | 1 hour | None |

### Week 3: Observability (4-6 hours)

| Order | Task | Time | Dependencies |
|-------|------|------|--------------|
| 3.1 | Setup Pino logger | 1 hour | 1.1 |
| 3.2 | Integrate logger in services | 2 hours | 3.1 |
| 3.3 | Setup Sentry | 1 hour | None |
| 3.4 | Add error boundaries | 1 hour | 3.3 |

### Week 4: Advanced (4-6 hours)

| Order | Task | Time | Dependencies |
|-------|------|------|--------------|
| 4.1 | Implement inventory reservation | 2 hours | None |
| 4.2 | Add abandoned cart detection | 2 hours | 2.1 |
| 4.3 | Performance testing & tuning | 2 hours | All above |

---

## Testing Strategy

### Unit Tests
- Service functions with mocked Prisma/Redis
- Zod validation schemas
- Pagination logic

### Integration Tests
- API endpoints with test database
- Queue workers with Redis mock
- Auth flow with token blacklist

### Performance Tests
- Query timing before/after N+1 fix
- Pagination memory usage
- Queue throughput under load

### E2E Tests
- Full checkout flow with queue
- Cart abandonment recovery
- Token revocation verification

---

## Rollback Plan

If issues arise, rollback procedures:

| Change | Rollback |
|--------|----------|
| Database indexes | `DROP INDEX IF EXISTS idx_xxx` |
| N+1 fix | Revert to separate queries |
| Queue checkout | Sync operations (slower but working) |
| Token blacklist | Disable blacklist check in auth |

---

## Monitoring After Deployment

Key metrics to track:

| Metric | Target | Alert |
|--------|--------|-------|
| Product query latency | <100ms | >500ms |
| Checkout response time | <500ms | >2s |
| Queue backlog | <100 jobs | >500 jobs |
| Error rate | <0.1% | >1% |
| Redis memory | <80% | >90% |

---

## Files to Create/Modify

### New Files
```
lib/
├── services/
│   ├── product.service.ts      # N+1 fixed
│   └── pagination.service.ts   # Cursor pagination
├── cache/
│   └── enhanced.ts             # Enhanced caching
├── queue/
│   ├── index.ts                # Queue setup
│   └��─ workers/
│       ├── order.worker.ts     # Order processing
│       └── email.worker.ts     # Email sending
├── auth/
│   └── blacklist.ts            # Token revocation
├── inventory/
│   └── reservation.ts          # Stock reservation
├── jobs/
│   └── abandoned-cart.ts       # Cart detection
└── logger.ts                   # Pino logger

prisma/
└── migrations/
    └── add_performance_indexes/
        └── migration.sql

app/
└── api/
    ├── products/route.ts        # Paginated + cached
    └── orders/create/route.ts   # Async processing
```

### Modified Files
```
lib/auth.ts                       # Add blacklist check
lib/rate-limit.ts                 # Enhanced limits
middleware.ts                     # Add blacklist middleware
app/products/page.tsx            # Add ISR
app/products/[slug]/page.tsx     # Add ISR
```

---

## Success Criteria

- [ ] Product queries < 100ms average
- [ ] Checkout completes < 500ms
- [ ] No N+1 queries in product listing
- [ ] Cursor pagination working
- [ ] Orders processed via queue
- [ ] Tokens invalidated on logout
- [ ] Structured logs in production
- [ ] No data loss on Redis failure
- [ ] Zero overbooking incidents