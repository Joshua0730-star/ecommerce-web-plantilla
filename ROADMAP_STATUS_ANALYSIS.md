# Análisis del estado actual y siguientes pasos (abril 2026)

Este documento aterriza el estado real del sistema con base en el código actual y propone un plan de ejecución por prioridad.

## 1) Estado real del sistema hoy

### Base técnica
- Aplicación en **Next.js 14.2.25 + React 19** con Prisma y PostgreSQL.
- UI mayormente enfocada en storefront (catálogo, carrito, checkout, cuenta).
- Existe middleware de rutas protegidas para páginas y APIs sensibles.

### Lo que sí está implementado (backend)
- **Autenticación completa base**: registro, login, refresh, logout, endpoint `me`, cookies httpOnly y JWT.
- **Verificación de email con código** para registro (`/api/auth/verify-email`) y almacenamiento en `VerificationCode`.
- **Rate limiting real** integrado con Upstash Redis para endpoints de auth.
- **Modelo de dominio robusto en Prisma** para usuarios, productos, inventario, órdenes, pagos, direcciones, auditoría y códigos de verificación.

### Lo que está incompleto o simulado
- **Órdenes y pagos**: rutas actuales (`/api/orders/create`, `/api/payments/process`) están simuladas con `console.log`, IDs por timestamp y sin persistencia real.
- **Cuenta de usuario (`/account`)**: vista con datos hardcodeados, sin consumir API real ni datos autenticados.
- **Carrito y checkout**: flujo client-side en contexto React y `sessionStorage`, sin reserva de stock ni validación final server-side.
- **Admin de catálogo**: no hay CRUD de productos/inventario expuesto.

## 2) Desajustes detectados entre roadmap y código

1. El roadmap marca pendiente verificación de email, pero esa parte ya está implementada.
2. El roadmap marca modelo de órdenes/pagos como hecho (correcto), pero su ejecución funcional aún no existe en APIs de negocio.
3. El middleware protege rutas, pero faltan capas de seguridad operativa (headers de seguridad, eventos de fraude, reuse detection de refresh token).
4. El frontend está adelantado en UX, pero backend transaccional (checkout/pago/órdenes) todavía está en fase mock.

## 3) Siguientes pasos recomendados (orden de impacto)

## Paso 1 — Cerrar “camino feliz” transaccional real (máxima prioridad)
**Objetivo:** poder crear una orden real y pagarla de forma confiable.

- Implementar `POST /api/orders/create` real con:
  - validación de carrito contra catálogo en DB,
  - cálculo server-side de totales,
  - creación transaccional de `Order` + `OrderItem`,
  - reserva de inventario (`Inventory.reserved`).
- Definir máquina de estados mínima de orden:
  - `PENDING -> PAID -> SHIPPED -> DELIVERED`,
  - `PENDING/PAID -> CANCELLED` con liberación de stock.

## Paso 2 — Integrar PSP (Stripe recomendado)
**Objetivo:** reemplazar pagos simulados por cobro real con webhooks seguros.

- Crear capa de integración de pagos (`createPaymentIntent`, `confirm`, `refund`).
- Persistir `Payment` con `externalId` y estados idempotentes.
- Webhook firmado para confirmar pago y actualizar orden a `PAID`.
- Reintentos idempotentes por clave de operación.

## Paso 3 — Convertir cuenta de usuario en módulo real
**Objetivo:** que `/account` y su navegación reflejen datos reales del usuario.

- API de perfil y direcciones CRUD (`/api/account/profile`, `/api/account/addresses`).
- Consumir `/api/auth/me` para hidratar sesión en frontend.
- Reemplazar datos hardcodeados por información de DB.
- Historial de pedidos en cuenta (`/account/orders`) con estado y fechas reales.

## Paso 4 — Endurecer seguridad y sesión
**Objetivo:** reducir riesgo de abuso y secuestro de sesión.

- Detección de **refresh token reuse** y revocación en cascada por usuario.
- Registro de eventos en `AuditLog` (login fail/success, refresh fail, order actions).
- Headers de seguridad en middleware (CSP progresiva, HSTS, X-Frame-Options, etc.).
- Límites separados por endpoint de alta sensibilidad (login, verify, refresh, order create).

## Paso 5 — Productividad operativa (DevEx + calidad)
**Objetivo:** evitar regresiones al acelerar desarrollo.

- CI con: typecheck, lint, test unitario, smoke e2e.
- Seeds de staging y fixtures reproducibles.
- Métricas mínimas: tasa de error 5xx, latencia p95/p99 en auth/checkout.

## 4) Plan sugerido en 3 sprints

### Sprint 1 (1–2 semanas): Checkout + Orden real
- API de creación de orden transaccional.
- Reserva/liberación de stock.
- Cuenta de usuario consume datos reales básicos.

### Sprint 2 (1–2 semanas): Pago real + webhooks
- Stripe + webhook + idempotencia.
- Sincronización Order/Payment y fallback de errores.

### Sprint 3 (1 semana): Seguridad + observabilidad
- Reuse detection de refresh token.
- Audit log integral.
- Dashboards/alertas básicas.

## 5) Definition of Done propuesta para la siguiente entrega

Se considera “sistema listo para beta cerrada” cuando:
- Un usuario puede registrarse, verificar email, iniciar sesión y mantener sesión estable.
- Puede crear orden con stock reservado en DB.
- Puede pagar (PSP real) y la orden cambia a `PAID` por webhook.
- Puede ver su pedido en `/account/orders`.
- Existen logs y alertas mínimas de errores críticos.

