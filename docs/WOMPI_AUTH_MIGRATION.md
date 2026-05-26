# Migración: Auth.js v5 + Wompi

## 1. Variables de entorno (CAP-BROS)

Copia esto a tu `.env` y completa con tus llaves de Wompi.

```env
# Auth.js v5
AUTH_SECRET="<openssl rand -base64 32>"
AUTH_URL="https://tu-dominio.com"
AUTH_TRUST_HOST="true"
AUTH_GOOGLE_ID="<client_id>.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="<client_secret>"

# Wompi (Sandbox)
WOMPI_API_BASE="https://sandbox.wompi.co/v1"          # producción: https://production.wompi.co/v1
WOMPI_PUBLIC_KEY="pub_test_f8IVFZW3gElYhu4csWsUjQMPk98q0k71"
NEXT_PUBLIC_WOMPI_PUBLIC_KEY="pub_test_f8IVFZW3gElYhu4csWsUjQMPk98q0k71"
WOMPI_PRIVATE_KEY="prv_test_xxxxxxxxxxxxxxxx"          # Dashboard → Llave privada
WOMPI_INTEGRITY_SECRET="test_integrity_xxxxxxxxxxxxxxxx"  # Dashboard → Secreto Integridad
WOMPI_EVENTS_SECRET="test_events_xxxxxxxxxxxxxxxx"        # Dashboard → Secreto Eventos
```

### Mapeo de credenciales Wompi

| Lo que ves en el dashboard | Variable en `.env`                       | Uso                                              |
| -------------------------- | ----------------------------------------- | ------------------------------------------------ |
| **Llave pública**          | `WOMPI_PUBLIC_KEY` + `NEXT_PUBLIC_WOMPI_PUBLIC_KEY` | URL del Web Checkout (visible al cliente)        |
| **Llave privada**          | `WOMPI_PRIVATE_KEY`                       | API server-side (consultar transacciones, etc.)  |
| **Secreto Integridad**     | `WOMPI_INTEGRITY_SECRET`                  | Firmar la transacción que enviamos al checkout   |
| **Secreto Eventos**        | `WOMPI_EVENTS_SECRET`                     | Verificar HMAC de los webhooks entrantes         |

**Nada se sube al cliente excepto `NEXT_PUBLIC_WOMPI_PUBLIC_KEY`.** Las otras tres son server-only.

## 2. Cómo se firman los pagos

### 2.1 Firma de Integridad (saliente, para crear transacción)

`lib/wompi.ts → buildIntegritySignature()` calcula:

```
SHA256( reference + amountInCents + currency + integritySecret )
```

Esta firma viaja en el query param `signature:integrity` del Web Checkout. Wompi rechaza la transacción si no coincide.

### 2.2 Firma de Eventos (entrante, para validar webhooks)

`lib/wompi.ts → verifyEventSignature()` toma el payload del webhook y reconstruye:

```
SHA256( concat(values_de_signature.properties) + timestamp + eventsSecret )
```

Compara con `payload.signature.checksum` con `timingSafeEqual`. Si no match → 401.

## 3. Endpoints relevantes

| Endpoint                          | Quién lo llama         | Propósito                                       |
| --------------------------------- | ----------------------- | ----------------------------------------------- |
| `POST /api/auth/[...nextauth]`    | Auth.js / cliente       | Login Google + Credentials, signOut, callback   |
| `POST /api/auth/register`         | Cliente                 | Crear cuenta + emitir código verificación email |
| `POST /api/auth/verify-email`     | Cliente                 | Verificar código y marcar `emailVerified`       |
| `POST /api/payments/process`      | Cliente (reintentar)    | Devuelve URL Web Checkout para orden PENDING    |
| `POST /api/payments/confirm`      | Cliente (polling)       | Consulta estado a Wompi si webhook tarda        |
| `POST /api/webhooks/wompi`        | Wompi                   | Único productor de cambios de estado de pago    |
| `GET  /api/account/events` (SSE)  | Cliente                 | Stream de eventos en vivo (`order.updated`)     |

## 4. Configurar webhook en Wompi

1. Dashboard Wompi → **Desarrolladores → Eventos** → **URL de eventos**
2. Pega: `https://tu-dominio.com/api/webhooks/wompi`
3. Suscríbete al evento `transaction.updated`.
4. Copia el **Secreto de Eventos** y pégalo en `WOMPI_EVENTS_SECRET`.

## 5. SSE: estado en vivo del pago

- Tras pagar, el usuario aterriza en `/checkout/confirmation?orderId=...&id=<txWompi>`.
- El componente `ConfirmationClient` abre `EventSource("/api/account/events")` (SSE existente).
- El webhook de Wompi llama a `publishUserEvent(userId, { type: "order.updated", ... })` → llega al cliente sin polling.
- Polling de respaldo: cada 5s a `/api/payments/confirm` por hasta ~1 min, por si SSE falla.

## 6. Configurar Google OAuth

1. https://console.cloud.google.com/apis/credentials
2. **Create credentials → OAuth client ID → Web application**
3. **Authorized redirect URI**: `https://tu-dominio.com/api/auth/callback/google` (también `http://localhost:3000/api/auth/callback/google` para dev).
4. Copia client ID y secret a `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`.

## 7. Aplicar cambios DB

```bash
pnpm prisma migrate deploy   # producción
# o
pnpm prisma migrate dev      # development (creará la migration ya existente en prisma/migrations/20260525_authjs_wompi)
```

La migration:
- Hace `User.passwordHash` y `User.name` opcionales (Google users no tienen password)
- Agrega `User.image`
- Crea tablas `Account`, `Session`, `VerificationToken` (Auth.js)
- Borra `RefreshToken` (reemplazada por `Session`)
- Cambia enum `PaymentProvider`: STRIPE/PAYPAL → WOMPI/MANUAL (los Payments con provider=STRIPE quedan migrados a WOMPI)

## 8. Cambios necesarios en `admin-panel-cb`

El admin panel recibe webhooks via `notifyAdminPanel({ type, data })` (firmado HMAC con `ADMIN_PANEL_WEBHOOK_SECRET`). **Los tipos siguen siendo los mismos** (`order.created`, `order.updated`, `notification.created`, `inventory.updated`), pero el payload de pagos ahora trae:

- `data.provider: "WOMPI"` en `order.created` / `order.updated`.
- En `order.updated`: `paymentStatus`, `paidAt|cancelledAt`, opcional `error`.

### Acciones recomendadas en admin-panel-cb

1. **UI de pedidos**: si renderizas el provider del pago, agrega "Wompi" a las etiquetas/iconos. Quita "Stripe" si solo lo usabas localmente.
2. **Filtros**: si filtras pagos por provider, actualizar el enum del lado admin (`STRIPE | PAYPAL | MANUAL` → `WOMPI | MANUAL`).
3. **Vínculo a transacción**: en lugar de abrir `https://dashboard.stripe.com/payments/<id>`, ahora abre `https://comercios.wompi.co/transactions/<externalId>` (el `Payment.externalId` guarda el `transactionId` de Wompi tras el webhook `transaction.updated`).
4. **Schema Prisma del admin** (si lo tiene replicado): aplicar la misma migración `PaymentProvider`. Si admin-panel-cb solo lee la DB compartida, esto ya está cubierto por la migration de CAP-BROS.
5. **No tocar el handshake** del webhook entre CAP-BROS y admin-panel-cb: la firma con `ADMIN_PANEL_WEBHOOK_SECRET` no cambió.

## 9. Limpieza

Archivos eliminados:
- `lib/stripe.ts`
- `app/api/webhooks/stripe/`
- `app/api/auth/login/`, `logout/`, `refresh/`, `me/`, `check-auth/`
- `scripts/test-payment.ts`
- Deps `stripe`, `@stripe/stripe-js` (`pnpm install` para limpiar lockfile)

Archivos clave nuevos:
- `auth.ts` (raíz) — config Auth.js
- `lib/auth-password.ts` — scrypt helpers (separados para no importar Prisma desde edge)
- `lib/wompi.ts`
- `app/api/webhooks/wompi/route.ts`
- `app/checkout/confirmation/confirmation-client.tsx` (SSE + polling)
- `prisma/migrations/20260525_authjs_wompi/migration.sql`
