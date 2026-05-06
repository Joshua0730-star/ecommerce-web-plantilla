# Local Development Setup

## Prerequisites

1. **Node.js 18+** with npm/pnpm
2. **PostgreSQL** running locally
3. **Redis** running locally (for BullMQ)
4. **BillionMail** running locally (for emails)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Database

```bash
# Run migrations
npx prisma migrate dev --name add_performance_indexes

# Generate Prisma client
npx prisma generate
```

### 3. Configure Environment

The `.env` file already has defaults for local development:

```env
DATABASE_URL="postgresql://app:app@localhost:5432/capbros"
SMTP_HOST="localhost"
SMTP_PORT="25"
REDIS_HOST="localhost"
REDIS_PORT="6379"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Start Services

**Terminal 1: Next.js Development Server**
```bash
npm run dev
```

**Terminal 2: BullMQ Worker**
```bash
npm run worker
```

**Terminal 3: Abandoned Cart Cron Job** (optional, for testing)
```bash
npm run cron:abandoned-cart
```

## Redis Setup

BullMQ requires a Redis server with **native Redis protocol** (not Upstash REST API).

### Option A: Docker (Recommended)
```bash
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

### Option B: Local Redis
Install and run Redis:
```bash
# Ubuntu/Debian
sudo apt install redis-server
sudo systemctl start redis

# macOS
brew install redis
brew services start redis
```

### Option C: Windows (WSL)
```bash
# Inside WSL
sudo apt install redis-server
redis-server
```

Add to `.env`:
```env
REDIS_HOST=localhost
REDIS_PORT=6379
```

## BillionMail Setup

### 1. Install BillionMail
```bash
# Clone repository
cd /opt && git clone https://github.com/aaPanel/BillionMail
cd BillionMail && bash install.sh
```

### 2. Configure Domain
1. Access BillionMail admin panel (port 8888)
2. Add your sending domain
3. Configure DNS records (SPF, DKIM, MX)
4. Create SMTP credentials

### 3. Update .env
```env
SMTP_HOST=localhost
SMTP_PORT=25
SMTP_USER=your_billionmail_user
SMTP_PASS=your_billionmail_password
SMTP_FROM="CAP-BROS <noreply@yourdomain.com>"
```

### 4. Test Email
```bash
npm run email:test your-email@example.com
```

## Testing

### Test Email Service
```bash
npm run email:test usuario@gmail.com
```

### Test Worker (Manual Job)
```typescript
// In your browser console or API route
import { enqueueOrderProcessing } from "@/lib/queue";

await enqueueOrderProcessing({
  orderId: "test-order-123",
  userId: "test-user-456",
  email: "test@example.com",
  orderNumber: "TEST001",
  totalAmount: 50000,
  items: [{ productName: "Test Cap", quantity: 1, price: 50000 }]
});
```

### Test Abandoned Cart Detection
```bash
# First, create an abandoned cart in your database, then:
npm run cron:abandoned-cart
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js dev server |
| `npm run worker` | Start BullMQ worker process |
| `npm run cron:abandoned-cart` | Run abandoned cart check once |
| `npm run email:test <email>` | Test SMTP connection and send test email |
| `npm run build` | Build for production |

## Troubleshooting

### Worker not connecting to Redis
```bash
# Check Redis is running
redis-cli ping
# Should return: PONG

# Check connection
redis-cli info | grep version
```

### Emails not sending
```bash
# Test BillionMail directly
telnet localhost 25

# Or use the test script
npm run email:test test@example.com
```

### Prisma errors
```bash
# Reset database
npx prisma migrate reset

# Or push schema directly
npx prisma db push
```

### BullMQ connection issues
BullMQ requires **raw Redis protocol**, not Upstash REST API. Make sure:
1. You have a local Redis running
2. `REDIS_HOST` and `REDIS_PORT` are set in `.env`
3. Redis accepts connections (check `bind 127.0.0.1` in redis.conf)

## Vercel Deployment Notes

When deploying to Vercel:

1. **Redis**: Use Upstash Redis (add-on) or a managed Redis provider
2. **Workers**: Use Vercel Edge Functions or separate worker deployment
3. **Cron**: Use Vercel Cron Jobs (`vercel.json`)

### vercel.json for Cron
```json
{
  "crons": [
    {
      "path": "/api/cron/abandoned-cart",
      "schedule": "0 * * * *"
    }
  ]
}
```