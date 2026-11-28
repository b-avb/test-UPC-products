# Plan corto — Paso 2: Modelo de datos con Prisma

1. **Infraestructura PostgreSQL 16 con Docker Compose (raíz del proyecto)**:
   - Copiar `/home/brayan/Downloads/paquete_candidato/docker-compose.yml` en la raíz del repositorio (`docker-compose.yml`, fuera de `monorepo/`).
   - Levantar el servicio `db` con `docker compose up -d db` y verificar que el contenedor `prueba-upc-db` quede en estado `healthy` en el puerto `5432`.

2. **Dependencias y variables de entorno en `monorepo/api/`**:
   - Instalar `prisma@^6` (devDependency) y `@prisma/client@^6` (dependency) sobre Node 22.
   - Configurar `DATABASE_URL=postgresql://prueba:prueba123@localhost:5432/productos_upc` tanto en `monorepo/api/.env` como en `monorepo/api/.env.example` (leída directamente desde `monorepo/api/.env`).

3. **Esquema Prisma (`monorepo/api/prisma/schema.prisma`) en `snake_case`**:
   - **Enums**:
     - `Role` (`@@map("role")`): `admin`, `manager`.
     - `ImportStatus` (`@@map("import_status")`): `LOADED`, `LOADED_WITH_WARNING`, `REJECTED`, `DUPLICATE_LINE`.
   - **`Category`** (`@@map("categories")`):
     - `code`: `String @id @db.VarChar(20)`.
   - **`SubCategory`** (`@@map("sub_categories")`):
     - `code`: `String @id @db.VarChar(30)`.
     - `categoryCode`: `String @map("category_code") @db.VarChar(20)` obligatorio, FK a `Category(code)` con `onDelete: Restrict` e índice `@@index([categoryCode])` (garantiza que toda subcategoría pertenezca a una única categoría).
   - **`Product`** (`@@map("products")`):
     - `id`: `Int @id @default(autoincrement())`.
     - `upcCode`: `String @unique @map("upc_code") @db.VarChar(12)` (texto para conservar ceros a la izquierda).
     - `upcDescription`: `String? @map("upc_description") @db.VarChar(200)` (opcional).
     - `subCategoryCode`: `String @map("sub_category_code") @db.VarChar(30)` obligatorio, FK a `SubCategory(code)` con `onDelete: Restrict` e índice `@@index([subCategoryCode])` (sin guardar `categoryCode` en `products`).
     - `dateAdded`: `DateTime @map("date_added") @db.Timestamptz(6)` obligatorio.
     - `updatedDate`: `DateTime @map("updated_date") @db.Timestamptz(6)` obligatorio.
     - `addedBy`: `String @map("added_by") @db.VarChar(100)` obligatorio.
     - `modifiedBy`: `String @map("modified_by") @db.VarChar(100)` obligatorio.
     - `sourceId`: `Int? @map("source_id")` (opcional y no único).
   - **`User`** (`@@map("users")`):
     - `id`: `Int @id @default(autoincrement())`.
     - `email`: `String @unique @db.VarChar(150)`.
     - `passwordHash`: `String @map("password_hash")`.
     - `role`: `Role`.
   - **`ImportRow`** (`@@map("import_rows")`):
     - `lineNumber`: `Int @id @map("line_number")`.
     - `rawLine`: `String @map("raw_line") @db.Text`.
     - `sourceId`: `String? @map("source_id") @db.VarChar(20)` (opcional).
     - `status`: `ImportStatus`.
     - `messages`: `String[]`.
     - `upcCode`: `String? @map("upc_code") @db.VarChar(12)` (opcional; nota de diseño para el futuro paso de carga: aquí solo se guardará el UPC limpio cuando tenga 12 dígitos válidos, y `null` en caso contrario conservando el valor original en `raw_line`).
     - `importedAt`: `DateTime @default(now()) @map("imported_at") @db.Timestamptz(6)`.

4. **Migración `init` + restricción `CHECK` SQL**:
   - Crear la migración inicial `init` (`prisma migrate dev --name init --create-only`).
   - Añadir en el `migration.sql` de `init` el `CHECK` sobre `products.upc_code`:
     ```sql
     ALTER TABLE "products"
     ADD CONSTRAINT "products_upc_code_check"
     CHECK (char_length("upc_code") = 12 AND "upc_code" ~ '^[0-9]{12}$');
     ```
   - Aplicar la migración sobre PostgreSQL 16 y regenerar `PrismaClient`.

5. **`PrismaModule` global y scripts en `monorepo/api/package.json`**:
   - Crear `src/prisma/prisma.service.ts` (`PrismaService extends PrismaClient` implementando `OnModuleInit` y `OnModuleDestroy`, sin uso de `any`) y `src/prisma/prisma.module.ts` con `@Global()`, registrándolo en `AppModule`.
   - Agregar en `monorepo/api/package.json`:
     - `"db:migrate": "prisma migrate deploy"`
     - `"db:reset": "prisma migrate reset --force"`

6. **Verificación**:
   - Ejecutar `db:migrate`, `lint`, `build` y tests en `monorepo/api/`, además de verificar contra `prueba-upc-db` dentro de bloques `BEGIN` / `ROLLBACK` (sin dejar ningún dato de prueba en la base) que el `CHECK` de `products.upc_code` rechace valores con longitud distinta de 12 o caracteres no numéricos y acepte UPCs con ceros a la izquierda.
