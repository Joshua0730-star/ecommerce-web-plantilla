# Guía de Migración: Sistema de Variantes de Producto

## Resumen

El sistema ha evolucionado de un modelo donde el inventario era global por producto a un modelo donde **cada variante (color + tamaño)** tiene su propio inventario independiente. Esto permite controlar el stock por cada combinación única.

---

## 1. Nuevo Schema de Base de Datos

### Modelos Principales

#### Product (Producto)
```prisma
model Product {
  id          String           @id @default(uuid())
  sku         String           @unique
  name        String
  slug        String           @unique
  price      Decimal          // Precio base (opcional si cada variante tiene precio)
  isActive   Boolean          @default(true)
  
  // Relaciones
  variants   ProductVariant[]  // Ahora tiene variantes
  images     ProductImage[]   // Imágenes generales del producto
}
```

#### ProductVariant (Variante de Producto)
```prisma
model ProductVariant {
  id         String   @id @default(uuid())
  productId  String              // FK a Product
  color      String?             // ej: "azul", "negro", null
  size      String?              // ej: "M", "L", "XL", null
  sku       String?              // SKU específico de la variante
  price     Decimal?            // Precio específico (override del precio base)
  isActive  Boolean  @default(true)
  
  // Relaciones
  product   Product  @relation(...)
  inventory Inventory?          // Inventario propio
  images   ProductImage[]        // Imágenes específicas de variante
  cartItems CartItem[]          // Items en carrito que referencian esta variante
  
  @@unique([productId, color, size])  // Una variante por combinación
}
```

#### Inventory (Inventario)
```prisma
model Inventory {
  id        String  @id @default(uuid())
  variantId String  @unique   // FK a ProductVariant (NO a Product)
  quantity Int     @default(0)   // Stock total
  reserved Int     @default(0)  // Reservado en carritos
  
  // Stock disponible = quantity - reserved
}
```

#### CartItem (Item del Carrito)
```prisma
model CartItem {
  id         String  @id @default(uuid())
  cartId     String
  productId  String              // Producto
  variantId  String?            // NUEVO: Variante específica
  quantity  Int
}
```

#### ProductImage (Imagen)
```prisma
model ProductImage {
  id        String  @id @default(uuid())
  productId String?             // Puede ser null si tiene variantId
  variantId String?            // FK a variante específica (opcional)
  url       String
  alt       String?
  color     String?            // DEPRECATED: usar variantId
  sortOrder Int     @default(0)
}
```

---

## 2. Cambios Importantes

### Antes (Modelo Viejo)
```
Producto "Camiseta azul"
├── colors: ["azul", "verde"]     ← Array simple, sin tracking
├── sizes: ["M", "L"]            ← Array simple, sin tracking
└── Inventory
    └── quantity: 10               ← UNA sola cantidad total
```

### Después (Modelo Nuevo)
```
Producto "Camiseta"
├── Variante: color="azul", size="M"
│   └── Inventory: quantity=5
├── Variante: color="azul", size="L"
│   └── Inventory: quantity=3
├── Variante: color="verde", size="M"
│   └── Inventory: quantity=8
└── Variante: color="verde", size="L"
    └── Inventory: quantity=0  ← Agotado, pero otras tallas disponibles
```

---

## 3. Sincronización de Productos Existentes

### Productos sin variantes
Si tienes productos existentes que **NO** tienen variantes creadas,你需要 crear al menos una variante "default" para cada producto:

```bash
# Para productos sin variantes, crear variante por defecto
POST /api/products/[id]/variants
{
  "color": null,
  "size": null,
  "quantity": <cantidad_actual_del_producto>
}
```

### Migración masiva
```bash
# Obtener todos los productos con inventory
GET /api/products?includeInventory=true

# Para cada producto:
POST /api/products/[id]/variants/bulk
{
  "variants": [
    { "color": null, "size": null, "quantity": 10 }
  ]
}
```

---

## 4. Endpoints de API

### Variantes

| Método | Endpoint | Descripción |
|--------|----------|------------|
| GET | `/api/products/[productId]/variants` | Listar todas las variantes de un producto |
| POST | `/api/products/[productId]/variants` | Crear una variante |
| GET | `/api/products/[productId]/variants/[variantId]` | Ver una variante específica |
| PATCH | `/api/products/[productId]/variants/[variantId]` | Actualizar variante |
| DELETE | `/api/products/[productId]/variants/[variantId]` | Eliminar variante |
| POST | `/api/products/[productId]/variants/bulk` | Crear múltiples variantes |

### Ejemplo: Crear variantes para un producto
```bash
POST /api/products/cmZx123abc/variants/bulk
Content-Type: application/json

{
  "variants": [
    {
      "color": "azul",
      "size": "M",
      "sku": "CAM-AZUL-M",
      "price": 49900,
      "quantity": 10,
      "imageUrls": [
        "/storage/v1/object/public/products/cam- azul-1.jpg",
        "/storage/v1/object/public/products/cam- azul-2.jpg"
      ]
    },
    {
      "color": "azul",
      "size": "L",
      "sku": "CAM-AZUL-L",
      "price": 49900,
      "quantity": 5,
      "imageUrls": []
    },
    {
      "color": "verde",
      "size": "M",
      "sku": "CAM-VERDE-M",
      "price": 49900,
      "quantity": 8
    },
    {
      "color": "verde",
      "size": "L",
      "sku": "CAM-VERDE-L",
      "price": 49900,
      "quantity": 0
    }
  ]
}
```

### Inventario

| Método | Endpoint | Descripción |
|--------|----------|------------|
| GET | `/api/inventory` | Listar inventario (con filtros) |
| PATCH | `/api/inventory` | Actualizar cantidad |

```bash
# Ver inventario de un producto
GET /api/inventory?productId=cmZx123abc

# Actualizar stock
PATCH /api/inventory
{
  "variantId": "variant-uuid",
  "quantity": 15
}

# Agregar stock
PATCH /api/inventory
{
  "variantId": "variant-uuid",
  "quantity": 5,
  "action": "add"
}

# Ver variantes con bajo stock
GET /api/inventory?lowStock=true
```

---

## 5. Flujo de Trabajo del Admin Panel

### Step 1: Crear Producto
1. Crear el producto base (sin variantes)
2. Generar combinaciones de variantes basadas en colores + tallas seleccionados

### Step 2: generar Variantes
```typescript
// Ejemplo: colores=["azul", "verde"], tallas=["S", "M", "L", "XL"]
// Total: 4 colores × 4 tallas = 16 variantes

const colors = ["azul", "verde"];
const sizes = ["S", "M", "L", "XL"];

const variants = [];
for (const color of colors) {
  for (const size of sizes) {
    variants.push({
      color,
      size,
      quantity: 0  // Por defecto 0, se actualiza después
    });
  }
}

// Crear todas las variantes
await fetch(`/api/products/${productId}/variants/bulk`, {
  method: "POST",
  body: JSON.stringify({ variants })
});
```

### Step 3: Asignar Imágenes a Variantes
Cada variante puede tener hasta 4 imágenes específicas:

```typescript
// Subir imagen a Supabase Storage
const uploadedUrl = await uploadToSupabase(file, "products");

// Crear registro de imagen asociada a variante
await prisma.productImage.create({
  data: {
    variantId: "variant-uuid",  // ← Importante: link a variante
    url: uploadedUrl,
    sortOrder: 0
  }
});
```

### Step 4: Gestionar Inventario
```typescript
// Check-in: agregar stock
await fetch("/api/inventory", {
  method: "PATCH",
  body: JSON.stringify({
    variantId: "variant-uuid",
    quantity: 50,
    action: "add"  // "add" | "subtract" | null (set)
  })
});
```

---

## 6. Consideraciones Importantes

### Imágenes por Variante
- Una imagen puede pertenecer a un **producto específico** (`productId`) o a una **variante específica** (`variantId`)
- Si subes imagen para "color azul", asígnala a la variante con `color="azul"` y `size=null`
- Máximo 4 imágenes por variante

### Selección en Carrito/Checkout
Cuando el usuario selecciona color y talla:
1. Buscar la variante que coincida con `color` + `size`
2. Usar `variantId` en el CartItem
3. En checkout, verificar disponibilidad de esa variante específica

### Stock Agotado
- Una variante puede estar agotada (`quantity=0`) pero el producto seguir activo
- Mostrar "Agotado" solo para esa combinación específica
- Permitir compra de otras combinaciones disponibles

### Precios por Variante
- Usar `variant.price` si existe
- Si no existe, usar `product.price` como fallback

---

## 7. Ejemplo de Respuesta de Producto

```json
{
  "id": "prod_123",
  "name": "Camiseta CAP-BROS",
  "price": 49900,
  "variants": [
    {
      "id": "var_azul_m",
      "color": "azul",
      "size": "M",
      "sku": "CAM-AZUL-M",
      "price": 49900,
      "isActive": true,
      "inventory": {
        "quantity": 10,
        "reserved": 1,
        "available": 9
      },
      "images": [
        { "url": "...", "sortOrder": 0 },
        { "url": "...", "sortOrder": 1 }
      ]
    },
    {
      "id": "var_azul_l",
      "color": "azul",
      "size": "L",
      "sku": "CAM-AZUL-L",
      "price": 49900,
      "isActive": true,
      "inventory": {
        "quantity": 5,
        "reserved": 0,
        "available": 5
      },
      "images": []
    },
    {
      "id": "var_verde_m",
      "color": "verde",
      "size": "M",
      "sku": "CAM-VERDE-M",
      "price": 49900,
      "isActive": true,
      "inventory": {
        "quantity": 0,
        "reserved": 0,
        "available": 0
      },
      "images": []
    }
  ]
}
```

---

## 8: Checklist de Implementación

- [ ] Crear modelo ProductVariant y actualizar relaciones
- [ ] Migrar productos existentes a variantes por defecto
- [ ] Actualizar UI de creación de producto para generar variantes
- [ ] Actualizar UI de gestión de inventario (ahora por variante)
- [ ] Actualizar proceso de upload de imágenes (asignar a variante)
- [ ] Actualizar selección de producto en catálogo (mostrar disponibilidad por variante)
- [ ] Actualizar carrito/checkout (usar variantId)
- [ ] Actualizar búsqueda/filtrado (filtrar por variante específica)

---

Para preguntas o dudas adicionales, consulta la documentación técnica en `/lib/product-variant.ts` para el servicio de variantes.