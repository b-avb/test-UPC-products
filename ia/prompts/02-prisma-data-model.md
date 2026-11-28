# Prompt 02 — Modelo de datos con Prisma

## Prompt inicial
vamos a crear el modelo de datos para `/home/brayan/Documents/work/salvador/prueba-productos-UPC/monorepo/api` , vamos a usar prisma.

para las tablas y columnas vamos a usar snake_case. He diseñado la base de datos de la siguiente forma 

Category: code PK varchar(20).
SubCategory: code PK varchar(30), categoryCode FK a Category, con índice.

REGLA: Una subcategoria siempre debe pertenece a una sola categoría

Product: id autoincrement, upcCode varchar(12) único (texto, NO numérico, para conservar los ceros a la izquierda),
upcDescription varchar(200) opcional, subCategoryCode FK a SubCategory con índice,
dateAdded y updatedDate timestamptz obligatorios, addedBy y modifiedBy varchar(100) obligatorios,
sourceId Int opcional y NO único (en el CSV hay Ids repetidos); solo es informativo.
Los únicos campos opcionales de Product son upcDescription y sourceId.

REGLA: la categoría del producto se obtiene de su subcategoría: no se guarda dos veces

User: id autoincrement, email varchar(150) único, passwordHash, role enum Role { admin, manager }.

ImportRow (guarda TODAS las filas del CSV, incluso las rechazadas): lineNumber Int PK, rawLine text,
sourceId varchar(20) opcional, status enum ImportStatus { LOADED, LOADED_WITH_WARNING, REJECTED, DUPLICATE_LINE },
messages String[], upcCode varchar(12) opcional, importedAt timestamptz.

todas las FK con onDelete: Restrict.
en la migración agrega un CHECK en products: upc_code para que sean 12 caracteres, todos digitos del 0 al 9, ningun otro caracter.

crea la migración init, un PrismaModule global con PrismaService y los scripts "db:migrate"
(prisma migrate deploy) y "db:reset" en package.json. DATABASE_URL se lee del .env de monorepo/api.

## Feedback sobre el plan
ya detuve la instancia de postgres en mi pc. Ajusta lo siguiente en el plan 

1. `/home/brayan/Downloads/paquete_candidato/docker-compose.yml` agrega este docker compose, dejalo en la raiz de todo el proyecto no dentro del monorepo
2. usa DATABASE_URL=postgresql://prueba:prueba123@localhost:5432/productos_upc en monorepo/api/.env y en monorepo/api/.env.example
3. levanta la base de datos con docker compose
4. para el paso de carga (no lo implementes todavía): en import_rows.upc_code solo se guarda el UPC limpio cuando tiene 12 dígitos; si no, null. El valor original queda en raw_line

## Aprobación y nota de verificación
dale

las pruebas del CHECK hazlas dentro de BEGIN y ROLLBACK para que no quede ningún dato de prueba en la base
