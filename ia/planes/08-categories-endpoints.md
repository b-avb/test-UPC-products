# Plan corto — Paso 8: Endpoints de consulta de categorías y subcategorías

1. **Arquitectura modular en `monorepo/api/src/categories/` (archivos pequeños, funciones atómicas y retornos tempranos)**:
   - `src/categories/categories.types.ts`: interfaces de respuesta tipadas sin `any` (`CategoryResponse { code: string }`, `SubCategoryResponse { code: string; categoryCode: string }`).
   - `src/categories/categories.service.ts`:
     - `findAllCategories()`: retorna todas las categorías ordenadas por `code` ascendente (`orderBy: { code: 'asc' }`).
     - `findSubCategoriesByCategoryCode(rawCategoryCode: string)`: normaliza el parámetro (`trim().toUpperCase()`), verifica primero que la categoría exista en `categories` (con retorno/excepción temprana `NotFoundException` `404` si no existe) y retorna sus subcategorías ordenadas por `code` ascendente.
   - `src/categories/categories.controller.ts`:
     - `GET /categories`
     - `GET /categories/:categoryCode/subcategories`
     - Ambos protegidos automáticamente por los guards globales (`JwtAuthGuard` y `RolesGuard`, accesibles tanto para `admin` como para `manager`).
   - `src/categories/categories.module.ts`: declara `CategoriesController` y `CategoriesService`, y se registra en `AppModule`.

2. **Pruebas de trazabilidad (`src/categories/categories.spec.ts`)**:
   - Respuesta `401` en ambos endpoints cuando no se envía `Authorization: Bearer <token>`.
   - `GET /categories` responde `200` con la lista ordenada tanto para `admin` como para `manager`.
   - `GET /categories/:categoryCode/subcategories` responde `200` con las subcategorías ordenadas de la categoría solicitada (soportando normalización a mayúsculas y devolviendo `[]` si la categoría existe pero no tiene subcategorías).
   - `GET /categories/:categoryCode/subcategories` responde `404` cuando la categoría no existe.
   - Ejecutar `eslint`, `npm run build` y `npm test` verificando todo en verde.

