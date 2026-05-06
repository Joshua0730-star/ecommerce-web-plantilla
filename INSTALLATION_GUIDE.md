# Installation Guide

## Prerequisites

- Node.js 18+ (recommended: 20 LTS)
- npm, yarn, or pnpm

## Step 1: Install Dependencies

Run these commands in the project root:

```bash
# Core dependencies for optimization
npm install bullmq ioredis pino pino-pretty @sentry/nextjs

# Dev dependencies
npm install -D @types/pino
```

## Step 2: Environment Variables

Add to your `.env` file:

```env
# BullMQ (uses existing Redis)
REDIS_URL=from_upstash

# Sentry (optional, create free account)
SENTRY_DSN=your_sentry_dsn_here
```

## Step 3: Verify Installation

```bash
# Check package.json includes the new dependencies
grep -E "bullmq|pino|@sentry" package.json
```

## Step 4: Database Migration

Run the performance indexes migration:

```bash
npx prisma migrate dev --name add_performance_indexes
```

## Step 5: Generate Prisma Client

```bash
npx prisma generate
```

## Troubleshooting

### BullMQ Connection Issues

If using Upstash Redis, BullMQ requires a different connection. Use ioredis directly:

```typescript
import Redis from 'ioredis';

const connection = new Redis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false
});
```

### Pino Pretty Not Working

If `pino-pretty` fails to load in production:

```bash
npm install pino-pretty --save
```

Or disable in production:

```typescript
const transport = process.env.NODE_ENV === 'development'
  ? { target: 'pino-pretty' }
  : undefined;
```