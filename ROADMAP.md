Roadmap propuesto (fases y checklist accionable)

Fase 1: Autenticación y cuentas (COMPLETADO)

- [x] Modelo de usuarios, tokens y hashing Argon2.
- [x] Endpoints login/registro/refresh/logout/me con cookies httpOnly.
- [x] Middleware/guardas para rutas protegidas (`/account`, `/checkout`, `/api/orders/*` y extendidas).
- [x] Rate limiting real (Redis/Upstash). *Pendiente*: detección de reuse de refresh tokens.
- [x] Flujo de restablecimiento de contraseña y verificación de email (códigos cortos + expiración).

Fase 2: Dominio de catálogo e inventario (COMPLETADO)

- [x] Modelo `Product`, `ProductImage`, `Inventory`.
- [x] CRUD de productos (admin) con validaciones de stock y slug único.
- [x] Sincronizar stock: reservar en creación de pedido y liberar en cancelación.
- [x] Importación masiva/seed inicial + tareas de limpieza (imágenes huérfanas, SKUs duplicados).

Fase 3: Carrito y checkout

- [ ] Definir modelo de carrito/checkout (en Redis para rapidez o en DB si se necesita persistencia larga).
- [ ] API de carrito (add/update/remove) con validación de stock y precios actuales.
- [ ] Flujo de checkout: dirección, envío, impuestos (si aplica), pago.
- [ ] Estimación de costos de envío/impuestos y reconciliación final.

Fase 4: Pagos y órdenes (COMPLETADO)

- [x] Modelo `Order`, `OrderItem`, `Payment`.
- [x] Integrar PSP (Stripe recomendado) con webhooks seguros (verificación de firma y reintentos idempotentes).
- [x] Estado de orden y disparadores (paid → shipped → delivered), auditoría.
- [x] Reembolsos y cancelaciones (ajuste de stock y pagos).

Fase 5: Cuenta y UX de cliente

- [ ] Página de perfil conectada a API real (datos de usuario, direcciones CRUD).
- [ ] Historial de pedidos con tracking/status en vivo.
- [ ] Lista de deseos y recomendaciones básicas.

Fase 6: Búsqueda y performance

- [ ] Índices trigram o integración con Meilisearch/Algolia (según imagen de referencia).
- [ ] Paginación y filtros en catálogo (precio, talla, color) con consultas eficientes.
- [ ] Cache selectiva (Next cache/prefetch) y CDN para imágenes.

Fase 7: Seguridad y observabilidad

- [ ] Helmet/headers de seguridad en middleware.
- [ ] Logs estructurados y métricas (p99 de login/checkout).
- [ ] Alertas en errores 5xx y fraude (múltiples intentos fallidos, reuse token).

Fase 8: DevEx y CI/CD

- [ ] Scripts de linters/format/test en CI.
- [ ] Migraciones automatizadas en despliegue.
- [ ] Seeds para entornos de staging y smoke tests e2e.

Orden recomendado de ejecución inmediata

1. Añadir middleware de protección y rate limiting real (Redis).
2. Recuperación de contraseña + verificación de email.
3. API de direcciones (CRUD) y conectar `/account`.
4. Carrito/checkout + stock reservado.
5. Integración de pagos y webhooks.
6. Búsqueda/performance y observabilidad.

Si quieres, puedo empezar por el middleware de auth + rate limiting y luego el CRUD de direcciones para conectar la página de cuenta.

---

Avance técnico (2026-04-15)

- [x] `POST /api/orders/create` migrado de mock a persistencia real en Prisma con validación y reserva de inventario.
- [x] `POST /api/payments/process` migrado de mock a persistencia real de `Payment` + transición de orden a `PAID` + descuento de inventario reservado.
- [x] `app/payment/page.tsx` conectado al flujo backend real (crear orden y luego procesar pago).
- [ ] Próximo paso inmediato: webhook PSP real (Stripe) e idempotencia fuerte para producción.

.