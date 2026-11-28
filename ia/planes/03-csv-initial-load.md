# Plan corto — Paso 3: Carga inicial del CSV (`npm run load`) y usuarios semilla

1. **Dependencias, variables de entorno y script CLI en `monorepo/api/`**:
   - Instalar `bcrypt` (dependency) y `@types/bcrypt` (devDependency) para hashear contraseñas con costo `10`.
   - Agregar `SEED_ADMIN_PASSWORD=Admin123!` y `SEED_MANAGER_PASSWORD=Manager123!` en `monorepo/api/.env` y `monorepo/api/.env.example` (validando al iniciar el comando que ambas variables estén definidas).
   - Agregar el script `"load": "ts-node -r tsconfig-paths/register src/cli/load.ts"` en `monorepo/api/package.json`, resolviendo `../../data/productos.csv` respecto a `monorepo/api`.

2. **Lectura del CSV y resolución previa de subcategoría → categoría**:
   - Leer `data/productos.csv` línea por línea conservando el número de línea real del archivo (`lineNumber`, donde la línea `1` es el encabezado y las filas de datos comienzan en la línea `2`) y el texto original exacto (`rawLine`).
   - Parsear cada fila respetando comillas dobles RFC 4180 (comas dentro de comillas como en `Id 109` y comillas escapadas `""` como en `Id 110`, rechazando comas sin entrecomillar que generen != 9 columnas como en `Id 118`).
   - **Pasada 1 (frecuencias de subcategoría)**: sobre todas las filas no duplicadas de 9 columnas con `CategoryCode` y `SubCategoryCode` no vacíos (ya con `trim` y en mayúsculas), contar apariciones de `(SubCategoryCode, CategoryCode)` para determinar la categoría ganadora de cada subcategoría o detectar si existe empate.

3. **Validación por fila acumulando todos los mensajes en español (`Pasada 2`)**:
   - **Regla 1**: si `rawLine` es idéntica a una fila de datos vista antes → `DUPLICATE_LINE` (indicando con qué número de línea está duplicada) y no se carga.
   - **Regla 2**: si al parsear no tiene exactamente 9 columnas → `REJECTED`.
   - **Regla 3**: aplicar `trim()` a los 9 campos y convertir `CategoryCode` y `SubCategoryCode` a `UPPERCASE`.
   - **Evaluación acumulada de errores (`REJECTED`)** sobre la fila de 9 columnas:
     - Campos obligatorios vacíos (`CategoryCode`, `SubCategoryCode`, `AddedBy`, `ModifiedBy`).
     - Regla de subcategoría: si su `SubCategoryCode` tuvo empate de categorías en el archivo o si el `CategoryCode` de la fila no coincide con la categoría mayoritaria de esa subcategoría.
     - `UpcCode`: debe tener exactamente 12 dígitos (`0-9`) y dígito verificador UPC-A válido; además, si choca con el `UpcCode` de una fila anterior del CSV que sí resultó válida para cargarse (`LOADED` o `LOADED_WITH_WARNING`), se rechaza indicando el número de línea con el que choca.
     - `DateAdded` y `UpdatedDate`: deben cumplir el formato estricto `YYYY-MM-DDTHH:mm:ssZ` y corresponder a una fecha real del calendario (verificando año/mes/día/hora en UTC para rechazar casos como `2026-02-30`).
     - `Id` (`sourceId`): si viene informado y no es entero válido se reporta; el `Id` repetido (ej. `Id 50`) se permite sin error ni advertencia.
   - **Evaluación acumulada de advertencias (`LOADED_WITH_WARNING`)** cuando no hubo errores:
     - `UpcDescription` vacío → advertencia y se guarda `null`.
     - `UpdatedDate < DateAdded` → advertencia y ambas fechas se guardan tal cual vienen en el CSV (respetando también `AddedBy` y `ModifiedBy` históricos).
   - Si no tiene errores ni advertencias → `LOADED`.
   - Para `import_rows.upc_code`: guardar el `UpcCode` limpio únicamente si cumple `/^[0-9]{12}$/`; en cualquier otro caso guardar `null`.

4. **Persistencia transaccional e idempotente en PostgreSQL**:
   - Ejecutar dentro de una transacción Prisma:
     - Crear categorías y subcategorías faltantes (`createMany` con `skipDuplicates: true`).
     - Insertar productos válidos únicamente si su `upcCode` no existe aún en `products` (si ya existe en base de datos, no se modifica nada para no pisar ediciones de la app).
     - Vaciar `import_rows` (`deleteMany`) e insertar todas las filas leídas de la ejecución actual.
     - Crear (o asegurar sin duplicar) los usuarios `admin@prueba.local` (`role: admin`) y `manager@prueba.local` (`role: manager`) guardando únicamente `passwordHash` con `bcrypt` costo `10`.

5. **Resumen en consola y verificación**:
   - Imprimir al finalizar: filas leídas, filas agregadas en esta ejecución, totales actuales en BD (categorías, subcategorías y productos), y el detalle de cada fila con problemas o advertencias (`lineNumber`, `status`, `sourceId`/`upcCode` y sus mensajes en español).
   - Verificar ejecutando `npm run load` dos veces seguidas (comprobando idempotencia y no duplicación), además de `lint`, `build` y tests unitarios de las reglas de validación/parseo sin usar `any`.

