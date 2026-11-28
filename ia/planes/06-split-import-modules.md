# Plan corto — Paso 6: Separación modular de `src/import/` en archivos pequeños por responsabilidad

1. **Tipos y constantes compartidas**:
   - `src/import/import.types.ts`: centraliza todas las interfaces y tipos del dominio de importación (`ParsedCsvLine`, `UpcValidationResult`, `IsoDateValidationResult`, `SubCategoryResolution`, `NormalizedCsvFields`, `ValidatedProductCandidate`, `EvaluatedImportRow`, `CsvEvaluationResult`, `LoadOptions`, `LoadExecutionSummary`, etc.).
   - `src/import/import.constants.ts`: centraliza encabezados esperados, expresiones regulares, topes de longitud/rango (`INT32_MIN`, `INT32_MAX`), `BCRYPT_COST` y correos de usuarios semilla.

2. **Carpeta `src/import/rules/` (un archivo por tema)**:
   - `src/import/rules/row-structure.rules.ts`: `assertValidHeader`, `toBoundedSourceId`, `checkDuplicateLineRule`, `checkColumnCountRule` y `normalizeRowFields`.
   - `src/import/rules/upc.rules.ts`: `computeUpcACheckDigit`, `validateUpcA` y `validateUpcRule`.
   - `src/import/rules/date.rules.ts`: `isWithinCalendarBounds`, `matchesUtcCalendarDate`, `parseStrictIsoUtcDate`, `validateIsoDateFieldRule` y `checkDateOrderWarningRule`.
   - `src/import/rules/category.rules.ts`: validación de `CategoryCode`, `SubCategoryCode` y consistencia con la resolución mayoritaria (`validateCategoryFieldsRule`, `validateSubCategoryCategoryRule`).
   - `src/import/rules/required-fields.rules.ts`: `validateRequiredMaxLengthField`, `validateSourceIdRule`, `validateDescriptionRule` y `validateAuditFieldsRule` (`AddedBy`, `ModifiedBy`).

3. **Resolución de subcategoría por mayoría en archivo propio**:
   - `src/import/subcategory-resolver.ts`: `decideCategoryWinner` y `resolveSubCategoryCategories`.

4. **Adelgazamiento de parser, orquestador y loader**:
   - `src/import/csv-parser.ts`: queda exclusivamente con la división física de líneas y el parser RFC 4180 (`splitCsvPhysicalLines`, pasos de estado y `parseCsvLine`).
   - `src/import/csv-validator.ts`: queda únicamente con `evaluateCsvContent` como orquestador (apoyado en el ensamblador privado `evaluateDataRow` que invoca `rules/*` y `subcategory-resolver.ts`).
   - `src/import/csv-loader.ts` + `src/import/load-summary.formatter.ts`: `csv-loader.ts` queda solo con la persistencia transaccional y semilla de usuarios, mientras que el formateo de reporte de consola pasa a `load-summary.formatter.ts` (actualizando el import en `src/cli/load.ts`).

5. **Pruebas y verificación**:
   - Actualizar los imports de `src/import/csv-validator.spec.ts` hacia los nuevos módulos y verificar con `eslint`, `npm run build`, `npm test` y `npm run load`.

