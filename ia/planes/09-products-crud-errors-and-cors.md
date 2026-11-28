# Plan corto — Paso 9: CRUD de productos, filtro global de errores 500 y CORS

1. **Variables de entorno, CORS estricto y manejo global de errores inesperados**:
   - Agregar `WEB_ORIGIN=http://localhost:3001` en `monorepo/api/.env` y `monorepo/api/.env.example`, leyéndolo de `ConfigService` (exigido sin fallback) mediante `src/common/config/cors.helper.ts` para habilitar CORS exclusivamente hacia ese origen en `configureApp`.
   - Crear `src/common/filters/all-exceptions.filter.ts` (registrado globalmente con `APP_FILTER`):
     - Respeta cualquier `HttpException` (`400`, `401`, `403`, `404`, `409`, etc.).
     - Ante errores inesperados genera un `errorId` (`randomUUID()`), registra el detalle completo/stack únicamente en el `Logger` del servidor y responde `500` con `{ statusCode: 500, message: 'Internal server error.', errorId }`.

2. **Arquitectura modular en `monorepo/api/src/products/` (archivos pequeños, funciones atómicas y retornos tempranos)**:
   - `src/products/products.constants.ts`: constantes de longitud máxima de campos.
   - `src/products/products.types.ts`: tipos estrictos sin `any` (`ProductWithSubCategory` y `ProductResponse` con `{ id, upcDescription, upcCode, categoryCode, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy }`).
   - `src/products/products.mapper.ts`:
     - `formatIsoUtcWithoutMillis(date)`: formatea `YYYY-MM-DDTHH:mm:ssZ` eliminando milisegundos.
     - `toProductResponse(product)`: proyecta los 9 campos requeridos obteniendo `categoryCode` desde `subCategory.categoryCode`.
   - `src/products/dto/upsert-product.dto.ts`:
     - Valida que `upcCode`, `categoryCode` y `subCategoryCode` sean obligatorios (respondiendo `400` e indicando explícitamente qué campo falta) y `upcDescription` opcional (`string | null`), aplicando `trim()` y mayúsculas en códigos.
     - Al estar activo `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`, cualquier intento del cliente de enviar `dateAdded`, `addedBy`, `updatedDate` o `modifiedBy` responde `400`.
   - `src/products/products.validator.ts`:
     - `assertValidUpcCode`: reutiliza `validateUpcA` (`src/import/rules/upc.rules.ts`) exigiendo 12 dígitos numéricos y dígito verificador UPC-A válido (`400` si falla).
     - `assertSubCategoryBelongsToCategory`: consulta `CategoriesService` y responde `400` si la categoría no existe o si la subcategoría no pertenece a esa categoría.
   - `src/products/products.service.ts`:
     - `findAll()`: lista productos ordenados por `id` ascendente mapeados a `ProductResponse`.
     - `findOne(id)`: responde `404` si no existe.
     - `create(dto, currentUser)`: valida UPC, valida categoría/subcategoría con `CategoriesService`, verifica unicidad de `upcCode` (`409` indicando que el código ya existe, incluyendo captura de error de índice único de base de datos `P2002` para responder `409` y nunca `500`), y asigna `dateAdded` y `updatedDate` con hora del servidor y `addedBy` y `modifiedBy` con `currentUser.email`.
     - `update(id, dto, currentUser)`: verifica que `id` exista (`404`), valida UPC y categoría/subcategoría, verifica que `upcCode` no lo tenga otro producto (`id !== currentId` → `409`, capturando también violación de índice único `P2002` como `409`, y permitiendo conservar su propio UPC), mantiene `dateAdded`/`addedBy` intactos y actualiza `updatedDate` con hora del servidor y `modifiedBy` con `currentUser.email`.
     - `remove(id)`: verifica que `id` exista (`404`) y elimina el producto.
   - `src/products/products.controller.ts`: expone `GET /products`, `GET /products/:id`, `POST /products` (`201`), `PUT /products/:id` (`200`) y `DELETE /products/:id` (`204`), usando `ParseIntPipe` en `:id` y `@CurrentUser()`.
   - `src/products/products.module.ts`: importa `CategoriesModule` y se registra en `AppModule`.

3. **Pruebas de trazabilidad completa (`src/products/products.spec.ts`)**:
   - CRUD completo para `admin` y bloqueo `403` para `manager` en `POST`, `PUT` y `DELETE` (permitiendo `GET` a ambos y `401` sin token).
   - `400` indicando el campo faltante cuando falta `upcCode`, `categoryCode` o `subCategoryCode` al crear o editar.
   - `400` por `upcCode` con longitud != 12 o dígito verificador inválido.
   - `400` cuando la subcategoría no pertenece a la categoría (vía `CategoriesService`).
   - `400` si el cliente intenta enviar `dateAdded`, `addedBy`, `updatedDate` o `modifiedBy` en el body.
   - `409` cuando el `upcCode` ya pertenece a otro producto (y `200` al editar un producto manteniendo su propio `upcCode`).
   - `404` en `GET /products/:id`, `PUT /products/:id` y `DELETE /products/:id` si el `id` no existe.
   - Verificación del contrato de salida (9 campos exactos, auditoría tomada del email del token y fechas en formato `YYYY-MM-DDTHH:mm:ssZ` sin milisegundos).
   - Error inesperado devolviendo `500` con mensaje genérico y `errorId` sin exponer detalles internos, y verificación de cabeceras CORS restringidas a `WEB_ORIGIN` (`http://localhost:3001`).
   - Ejecutar `eslint`, `npm run build` y `npm test` verificando todo en verde.

