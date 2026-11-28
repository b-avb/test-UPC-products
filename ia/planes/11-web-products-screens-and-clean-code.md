# Plan corto — Paso 11: Pantallas de productos y estandarización de código limpio en `monorepo/web`

1. **Corrección y estandarización de lo existente en el frontend (enum de rol, constantes HTTP y reglas de atomicidad)**:
   - Definir `enum UserRole { Admin = 'admin', Manager = 'manager' }` en `src/lib/api/api.types.ts` y reemplazar toda comparación literal con `'admin'` o `'manager'` en `jwt-decoder.ts`, `auth-context.tsx`, `app-header.tsx` y componentes nuevos.
   - Definir `HTTP_STATUS` en `src/lib/api/api.constants.ts` (`NETWORK_ERROR`, `NO_CONTENT`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_SERVER_ERROR`) y reemplazar todos los números mágicos HTTP en `api-client.ts`, `api-error.helper.ts` y vistas.
   - Conservar en `ApiClientError` el arreglo `messages: string[]` devuelto por la API para poder asociar errores `400` al campo correspondiente, manteniendo archivos pequeños, funciones atómicas, retornos tempranos y cero `any`.

2. **Tipos, servicios API, validadores y utilidades de productos (`src/lib/products/` y `src/lib/ui/`)**:
   - `src/lib/products/products.types.ts` y `products.constants.ts`: tipos `Product`, `Category`, `SubCategory`, `ProductFormPayload` (únicamente `{ upcCode, upcDescription, categoryCode, subCategoryCode }`, sin enviar jamás `dateAdded`, `addedBy`, `updatedDate` ni `modifiedBy`), `ProductFormValues` y `ProductFieldErrors`.
   - `src/lib/products/products.api.ts`: funciones atómicas sobre el cliente único (`fetchProducts`, `fetchProductById`, `createProduct`, `updateProduct`, `deleteProduct`, `fetchCategories`, `fetchSubCategories`).
   - `src/lib/products/upc-validator.ts`: validación cliente de 12 dígitos numéricos y dígito verificador UPC-A antes de enviar.
   - `src/lib/products/product-form.validator.ts`: validación atómica de campos obligatorios + UPC en cliente, y mapeador `mapApiErrorToFormErrors` que traduce `409` (`HTTP_STATUS.CONFLICT`) a `"Este código UPC ya existe."` en `upcCode` y distribuye los mensajes `400` (`HTTP_STATUS.BAD_REQUEST`) en el campo que corresponda (`upcCode`, `upcDescription`, `categoryCode`, `subCategoryCode`).
   - `src/lib/products/date-formatter.ts`: `formatUtcDateTime` que formatea siempre en zona horaria `UTC` (`YYYY-MM-DD HH:mm:ss UTC`).
   - `src/lib/ui/flash-message.ts`: almacén ligero de notificación para mostrar la confirmación en el listado tras crear o editar.

3. **Componentes modulares en español con Tailwind (`src/components/products/` y `src/components/auth/`)**:
   - `src/components/auth/admin-route.tsx`: protege rutas de creación/edición usando `UserRole.Admin` (redirigiendo a `/products` si un `UserRole.Manager` intenta entrar por URL).
   - `src/components/products/products-table.tsx`: tabla limpia con `Descripción` (`UpcDescription`), `Código UPC` (`UpcCode`), `Categoría`, `Subcategoría`, `Fecha de alta (UTC)` y `Fecha de modificación (UTC)`, enlace a detalle para todos y botones de `Editar` y `Eliminar` visibles solo para `UserRole.Admin`.
   - `src/components/products/confirm-delete-modal.tsx`: diálogo de confirmación antes de ejecutar `DELETE /products/:id`; al confirmar elimina el producto del estado del listado y muestra confirmación.
   - `src/components/products/product-detail-card.tsx`: muestra los 9 campos completos del producto con fechas en UTC y acciones según `UserRole`.
   - `src/components/products/product-form.tsx`: formulario compartido para crear y editar con selectores de categoría y subcategoría; al cambiar la categoría limpia `subCategoryCode` y recarga las subcategorías de la nueva categoría, valida antes de enviar, pinta errores `409` y `400` por campo, y tras guardar registra el mensaje de confirmación y vuelve a `/products` con el listado actualizado.

4. **Rutas de App Router (`src/app/products/`)**:
   - `src/app/products/page.tsx`: listado principal, banner de confirmación, botón `"Nuevo producto"` (solo `UserRole.Admin`) y flujo de eliminación con confirmación.
   - `src/app/products/new/page.tsx`: pantalla de alta protegida con `ProtectedRoute` + `AdminRoute`.
   - `src/app/products/[id]/page.tsx`: pantalla de detalle completo (envuelta en `<Suspense>` compatible con `cacheComponents` de Next.js 16).
   - `src/app/products/[id]/edit/page.tsx`: pantalla de edición precargada protegida con `ProtectedRoute` + `AdminRoute` (con `<Suspense>`).

5. **Verificación**:
   - Ejecutar `npm run lint` y `npm run build` en `monorepo/web/` con Node 22 comprobando cero errores, cero advertencias, cero `any`, cero comparaciones literales de rol y cero códigos HTTP sueltos.

