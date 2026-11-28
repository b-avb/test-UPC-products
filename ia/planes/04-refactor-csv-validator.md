# Plan corto — Paso 4: Refactorización atómica y sin `if` anidados en `csv-validator.ts`

1. **Separación atómica de cada regla en funciones puras independientes**:
   - `assertValidHeader`: valida el encabezado de la línea 1 con retorno/error temprano.
   - `checkDuplicateLineRule`: evalúa la regla de línea idéntica (`DUPLICATE_LINE`) usando cláusulas de guarda y helper plano `extractPreviewIdentifiers`.
   - `checkColumnCountRule`: evalúa comillas mal formadas y conteo exacto de 9 columnas (`REJECTED`).
   - `normalizeRowFields`: aplica `trim()` a las 9 columnas y convierte `CategoryCode` y `SubCategoryCode` a mayúsculas.
   - `validateSourceIdRule`: valida `Id` opcional como entero de 32 bits sin bloques anidados.
   - `validateDescriptionRule`: valida longitud máxima de `UpcDescription` y genera la advertencia cuando viene vacío (`null`).
   - `validateUpcRule`: valida obligatoriedad, 12 dígitos numéricos, dígito verificador UPC-A y colisión con líneas previas cargadas, devolviendo además `cleanUpc` (`string | null`).
   - `validateRequiredMaxLengthField`: función atómica reutilizable para campos obligatorios con tope de longitud (`CategoryCode`, `SubCategoryCode`, `AddedBy`, `ModifiedBy`).
   - `validateSubCategoryCategoryRule`: evalúa la pertenencia de la subcategoría a su categoría mayoritaria o empate a partir del mapa precalculado en `resolveSubCategoryCategories` + `decideCategoryWinner`.
   - `validateIsoDateFieldRule`: valida formato `YYYY-MM-DDTHH:mm:ssZ` y validez real de calendario para `DateAdded` y `UpdatedDate`.
   - `checkDateOrderWarningRule`: evalúa la advertencia cuando `UpdatedDate < DateAdded`.

2. **Eliminación total de `if` anidados mediante retornos tempranos (`guard clauses`)**:
   - Reemplazar todos los `if / else if / else` anidados en `resolveSubCategoryCategories`, en cada validador atómico y en el orquestador por fila (`evaluateDataRow`) por retornos tempranos planos (`if (...) return ...;` / `if (...) continue;`), manteniendo intactos la firma pública `evaluateCsvContent`, el tipado estricto (cero `any`) y los mensajes en español.

3. **Verificación**:
   - Ejecutar `npm test`, `npm run lint`, `npm run build` y `npm run load` en `monorepo/api/` para confirmar que todas las pruebas y el resultado de carga permanecen en verde.

