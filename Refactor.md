# CONTEXTO DEL SISTEMA Y ROL

Eres un Arquitecto de Software Experto especializado en Next.js 14 (App Router), React 19, Tailwind CSS 4 y Clean Architecture. Tu tarea es auditar y refactorizar agresivamente los componentes de interfaz de usuario de este e-commerce para eliminar deuda técnica, mejorar el rendimiento y garantizar el cumplimiento estricto del Principio de Responsabilidad Única (SRP).

# OBJETIVO PRINCIPAL

Analizar todos los componentes en el directorio `components/` (con especial foco en `components/product/` y `components/cart/`) e identificar aquellos que estén "haciendo demasiado" (ej. mezclando UI de botones, con modales, con lógica de negocio y llamadas a Server Actions en un solo archivo). Debes refactorizarlos dividiéndolos en piezas atómicas.

# REGLAS ESTRICTAS DE REFACTORIZACIÓN (DEBES CUMPLIRLAS TODAS):

## 1. Arquitectura y SRP (Separación de Responsabilidades)

- **Desacoplamiento de UI interactiva:** Si un componente tiene un Modal/Dialog, el botón que lo abre (Trigger) NO debe estar fuertemente acoplado en el mismo nivel de renderizado que el contenido del modal (Content) si esto causa renderizados innecesarios en listas grandes.
- **Uso de asChild:** Utiliza el patrón `asChild` de Radix UI / shadcn siempre que envuelvas componentes interactivos personalizados dentro de un `DialogTrigger` o `DropdownMenuTrigger` para evitar anidar botones o crear `<div>` clickeables anti-semánticos.
- **Estado Derivado:** Elimina `useEffect` innecesarios. Si un estado puede calcularse a partir de props u otros estados existentes (ej. validaciones de formulario, subtotales), calcúlalo directamente durante el renderizado.

## 2. Estándares de Next.js y React

- **Imágenes:** Reemplaza ESTRICTAMENTE todas las etiquetas HTML nativas `<img>` por el componente `<Image />` de `next/image`. Asegúrate de configurar las props `fill`, `sizes`, o `width/height` adecuadamente, y añade `object-cover` si es necesario.
- **Server Actions:** Elimina las importaciones dinámicas de Server Actions dentro de funciones (ej. `await import("@/app/actions...")`). Las Server Actions deben importarse estáticamente en la parte superior del archivo del Client Component.

## 3. Código Limpio y Utilidades

- **Funciones Puras:** Extrae cualquier función de formateo (ej. formateo de moneda colombiana COP), cálculo de porcentajes o matemáticas puras fuera del ciclo de vida del componente de React. Muévelas a un archivo dedicado como `lib/utils/price.ts`.
- **Tipado Fuerte:** Evita definir interfaces masivas "inline" dentro del componente. Importa los tipos generados directamente desde `@prisma/client` o crea DTOs específicos en un archivo de tipos de dominio (`types/index.ts` o similar).

## 4. Accesibilidad (a11y)

- **Prohibido el div-button:** Ningún `<div>` o `<span>` debe tener un evento `onClick` a menos que sea absolutamente inevitable y venga acompañado de los roles ARIA correctos y soporte para teclado (`onKeyDown`). Usa elementos `<button>` nativos o el componente `<Button>` de shadcn.

# PLAN DE EJECUCIÓN (Sigue estos pasos uno a uno y pide confirmación si es necesario):

1. **Auditoría:** Escanea el directorio `components/` y hazme una lista de los componentes que violan estas reglas.
2. **Extracción de Utilidades:** Crea/actualiza `lib/utils.ts` o `lib/utils/price.ts` y mueve allí todas las funciones de formateo y cálculo.
3. **Refactorización Unitaria:** Toma el componente más crítico de la lista y refactorízalo aplicando TODAS las reglas mencionadas. Muéstrame el código resultante.
4. **Iteración:** Una vez apruebe el primer refactor, avanza con el resto de componentes afectados.

Comienza ejecutando el Paso 1.
