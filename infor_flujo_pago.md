POST /checkout 200 in 1573ms (next.js: 3ms, application-code: 1570ms)
└─ ƒ createCheckoutSession({"address":"Calle 110 #N 13","city":"Valledupar","country":"Colombia","...":"7 items not stringified"}) in 1521ms app/actions/checkout.ts
[2026-05-11 16:12:53.153 -0500] INFO: Checkout session created
service: "cap-bros"
env: "development"
orderId: "6aff8c7c-f8a9-4325-aa91-c441a66ea0bd"
stripeSessionId: "cs_test_b19rchHEoLgjU182ekPKYgqOiSRYFcQ9YDbwCfwv2nDzms3nGhdNdFK67s"
stripeSessionUrl: "https://checkout.stripe.com/c/pay/cs_test_b19rchHEoLgjU182ekPKYgqOiSRYFcQ9YDbwCfwv2nDzms3nGhdNdFK67s#fidnandhYHdWcXxpYCc%2FJ2FgY2RwaXEnKSdicGRmZGhqaWBTZHdsZGtxJz8nZmprcXdqaScpJ2R1bE5gfCc%2FJ3VuWnFgdnFaMDRWX2RdNDdgYFNMaFBiNG5JaExKRm1nfDN0fXZtTnJHZDR%2Fd1QxU2MzSUpqfzNGUmA0aERhQE1sf2MzTT03XH1fSXxuYFBqUEQ2PVBkSVxDcEg1VVR2Y3Q1NVFMT39kVTwyJyknY3dqaFZgd3Ngdyc%2FcXdwYCknZ2RmbmJ3anBrYUZqaWp3Jz8nJmNjY2NjYycpJ2lkfGpwcVF8dWAnPydocGlxbFpscWBoJyknYGtkZ2lgVWlkZmBtamlhYHd2Jz9xd3BgeCUl"
userId: "53211ba9-512e-4335-acf3-60257f3093d0"
total: 119000
duration: 1519
[2026-05-11 16:12:53.171 -0500] WARN: Admin webhook delivery failed
service: "cap-bros"
env: "development"
type: "notification.created"
error: "fetch failed"
[2026-05-11 16:12:53.173 -0500] WARN: Admin webhook delivery failed
service: "cap-bros"
env: "development"
type: "order.created"
error: "fetch failed"
POST /api/webhooks/stripe 200 in 1470ms (next.js: 1437ms, application-code: 34ms)
POST /api/webhooks/stripe 200 in 12ms (next.js: 5ms, application-code: 7ms)
[2026-05-11 16:13:29.691 -0500] INFO: Payment intent succeeded
service: "cap-bros"
env: "development"
paymentIntentId: "pi_3TW18m2eeVImUg1k07JPXYaF"
amount: 11900000
POST /api/webhooks/stripe 200 in 30ms (next.js: 23ms, application-code: 7ms)
[2026-05-11 16:13:29.768 -0500] INFO: BullMQ using Upstash Redis TCP
service: "cap-bros"
env: "development"
host: "flying-bat-40296.upstash.io"
[2026-05-11 16:13:30.893 -0500] INFO: Email sent successfully
service: "cap-bros"
env: "development"
messageId: "30e4fec2-50e7-4282-b17c-db691263d635"
to: "josuemarchena0730@gmail.com"
subject: "Pedido #6AFF8C7C confirmado ÔÇö CAP-BROS"
[2026-05-11 16:13:30.893 -0500] INFO:
service: "cap-bros"
env: "development"
operation: "email.send"
duration: 1118.6702
status: "success"
[2026-05-11 16:13:30.893 -0500] INFO:
service: "cap-bros"
env: "development"
operation: "email.sendOrderConfirmation"
duration: 1119.9094
orderId: "6aff8c7c-f8a9-4325-aa91-c441a66ea0bd"
status: "success"
[2026-05-11 16:13:30.893 -0500] INFO: Order payment confirmed via webhook
service: "cap-bros"
env: "development"
orderId: "6aff8c7c-f8a9-4325-aa91-c441a66ea0bd"
stripeSessionId: "cs_test_b19rchHEoLgjU182ekPKYgqOiSRYFcQ9YDbwCfwv2nDzms3nGhdNdFK67s"
amount: 11900000
[2026-05-11 16:13:30.903 -0500] WARN: Admin webhook delivery failed
service: "cap-bros"
env: "development"
type: "order.updated"
error: "fetch failed"
POST /api/webhooks/stripe 200 in 1225ms (next.js: 14ms, application-code: 1212ms)
[2026-05-11 16:13:30.915 -0500] WARN: Admin webhook delivery failed
service: "cap-bros"
env: "development"
type: "notification.created"
error: "fetch failed"
[2026-05-11 16:13:31.138 -0500] INFO: Order job enqueued
service: "cap-bros"
env: "development"
jobId: "1"
orderId: "6aff8c7c-f8a9-4325-aa91-c441a66ea0bd"
POST /api/webhooks/stripe 200 in 47ms (next.js: 39ms, application-code: 7ms)
GET /checkout/confirmation?session_id=cs_test_b19rchHEoLgjU182ekPKYgqOiSRYFcQ9YDbwCfwv2nDzms3nGhdNdFK67s 200 in 1307ms (next.js: 483ms, application-code: 824ms)

## Problemas encontrados

- Despues de realizar un pago exitosamente. los pedidos no se reflejan bien o se cae la conexion con la db.

- No Sale la notificacion en el otro sistema sobre los eventos (nuevo pedido, pago confirmado/exitoso, etc)
