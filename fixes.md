Ahora tengo una visión completa. Aquí está el resumen de todos los cambios necesarios:

---

# Plan de Corrección Sistema Cliente CAP-BROS

## Resumen Ejecutivo

El sistema cliente necesita actualizaciones para funcionar con el nuevo modelo de datos que usa **ProductVariant** en lugar de campos arrays en Product. También faltan endpoints esenciales.

---

## 1. Endpoints con Campos Inválidos (ya no existen en schema)

### 1.1 `app/api/products/[id]/route.ts` (GET)

- **Línea 61**: Eliminar `careInstructions: product.careInstructions`
- Los colores/tallas ya se extraen correctamente de las variantes (líneas 41-42)

### 1.2 `app/api/products/route.ts` (GET)

- **Línea 76**: Eliminar `careInstructions: p.careInstructions`
- Los colores/tallas ya se extraen correctamente de las variantes (líneas 57-58)

### 1.3 `app/api/public/products/route.ts` (GET)

- **Líneas 77-78**: Cambiar `colors: p.colors || []` y `sizes: p.sizes || []` por extracción desde variantes
- **Línea 84**: Cambiar `stock: (p.inventory?.quantity || 0) - (p.inventory?.reserved || 0)` por cálculo desde variantes
- También necesita actualizar el mapeo para usar el servicio correctamente

### 1.4 `app/api/admin/products/route.ts` (POST)

- **Línea 77**: Eliminar `careInstructions: body.careInstructions || []`
- **Líneas 101-102**: Los colores/tallas ya se procesan correctamente creando variantes

---

## 2. Endpoints que Faltan

### 2.1 PATCH /api/admin/products/[id] - ACTUALIZAR PRODUCTO

**Ubicación**: Crear `app/api/admin/products/[id]/route.ts`

Debe permitir:

- Actualizar campos básicos del producto (nombre, precio, categoría, etc.)
- Agregar/actualizar variantes (colores × tallas)
- Actualizar imágenes
- Toggle de isActive (soft delete)
- Invalidar cache correctamente

### 2.2 PUT /api/admin/products/[id]/variants/[variantId] - ACTUALIZAR VARIANTE

**Ubicación**: Ya existe `app/api/products/[id]/variants/[variantId]/route.ts` pero necesita verificar que funcione para admin

### 2.3 DELETE /api/admin/products/[id]/variants/[variantId] - ELIMINAR VARIANTE

**Ubicación**: Ya existe, verificar que funcione para admin

---

## 3. Otros Archivos a Revisar

### 3.1 `lib/services/product.service.ts`

- **Líneas 81, 172, 219**: Usan `inventory` como campo directo - funciona porque lo calculan manualmente
- El servicio ya está bien implementado extrayendo colores/tallas desde variantes

### 3.2 `app/api/filters/route.ts`

- Ya está correctamente implementado usando variantes

---

## 4. Cambios de Cache

El sistema de cache ya está implementado con invalidación correcta en:

- `app/api/admin/products/route.ts` (líneas 167, 195)
- `lib/cache/product-cache.ts`

---

## 5. Checklist de Archivos a Modificar

| Archivo                                | Acción | Descripción                               |
| -------------------------------------- | ------ | ----------------------------------------- |
| `app/api/products/[id]/route.ts`       | EDITAR | Eliminar careInstructions de respuesta    |
| `app/api/products/route.ts`            | EDITAR | Eliminar careInstructions de respuesta    |
| `app/api/public/products/route.ts`     | EDITAR | Usar colores/tallas desde variantes       |
| `app/api/admin/products/route.ts`      | EDITAR | Eliminar careInstructions, verificar POST |
| `app/api/admin/products/[id]/route.ts` | CREAR  | Agregar PATCH para actualizar productos   |

---

## 6. Modelo de Datos Actual (para referencia)

```
Product {
  id, sku, name, slug, description, price, currency, isActive,
  createdAt, updatedAt, category, features[], isBestseller,
  isLimited, isNew, material, originalPrice
  → images (ProductImage[])
  → variants (ProductVariant[])
}

ProductVariant {
  id, productId, color, size, sku, price, isActive
  → inventory (Inventory)
  → images (ProductImage[])
}

Inventory {
  id, variantId, quantity, reserved, location
}
```

---

¿Quieres que proceda a implementar todos estos cambios?
