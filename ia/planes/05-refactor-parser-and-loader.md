# Plan corto — Paso 5: Refactorización atómica y sin `if` anidados en `csv-parser.ts` y `csv-loader.ts`

1. **Refactorización de `csv-parser.ts` (funciones atómicas y máquina de estados plana)**:
   - Reemplazar los `if / else` anidados de `parseCsvLine` por un estado explícito (`UNQUOTED | IN_QUOTES | AFTER_CLOSING_QUOTE`) y manejadores atómicos con retornos tempranos:
     - `consumeInQuotesStep`: procesa caracteres entre comillas y comillas escapadas `""`.
     - `consumeAfterClosingQuoteStep`: procesa separador `,`, espacios o error tras cierre de comillas.
     - `consumeUnquotedStep`: procesa apertura de comillas, separador `,` o carácter normal.
     - `dispatchParserStep`: despacha según el modo actual con retornos tempranos planos.
   - Extraer `computeUpcACheckDigit` (usando factor `index % 2 === 0 ? 3 : 1` sin `if/else`) para dejar `validateUpcA` con un único retorno temprano.
   - Extraer los predicados `isWithinCalendarBounds` y `matchesUtcCalendarDate` para que `parseStrictIsoUtcDate` quede con guardas planas sin bloques complejos.

2. **Refactorización de `csv-loader.ts` (pasos transaccionales atómicos y sin bloques anidados)**:
   - Dividir `executeInitialLoad` en funciones pequeñas de responsabilidad única con `Prisma.TransactionClient` y retornos tempranos:
     - `assertValidLoadOptions`: valida contraseñas semilla y existencia del archivo CSV con guardas planas.
     - `hashSeedPasswords`: genera los hashes `bcrypt` (costo `10`) de `admin` y `manager`.
     - `extractUniqueCategories` y `extractUniqueSubCategories`: mapeadores puros de datos.
     - `ensureCategories` y `ensureSubCategories`: inserción idempotente con retorno temprano si la lista está vacía.
     - `insertMissingProducts`: consulta UPCs existentes, filtra nuevos productos e inserta solo los faltantes con retornos tempranos.
     - `replaceImportRows`: limpia `import_rows` y registra las filas de la corrida actual con guarda temprana.
     - `upsertSeedUser` y `seedDefaultUsers`: aseguran `admin@prueba.local` y `manager@prueba.local`.
     - `fetchCatalogCounts`: obtiene conteos finales de `categories`, `sub_categories` y `products`.
   - Extraer `formatIssueRowLine` y `formatIssueLines` con retorno temprano (`['  None.']`) para eliminar el `if / else` en `formatLoadSummary`.

3. **Verificación**:
   - Ampliar pruebas unitarias para cubrir los helpers atómicos del parser y formateador, y ejecutar `eslint`, `npm run build`, `npm test` y `npm run load` en `monorepo/api/`.

