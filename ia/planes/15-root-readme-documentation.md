# Plan corto — Paso 15: Documentación completa en `README.md` (en inglés técnico)

1. **Requisitos previos y guía paso a paso desde cero**:
   - Detallar prerrequisitos (Node.js 22+, `npm`, Docker y Docker Compose para PostgreSQL 16).
   - Secuencia reproducible desde un clon limpio:
     1. Levantar PostgreSQL 16 con `docker compose up -d db` (y mención opcional del perfil `tools` para Adminer).
     2. Copiar los archivos `.env.example` a `.env` en `monorepo/api/` y `monorepo/web/`.
     3. Instalar dependencias en `monorepo/api/`, aplicar migraciones (`npm run db:migrate`), ejecutar la carga inicial (`npm run load`) e iniciar la API en `:3000` (`npm run start:dev`).
     4. Instalar dependencias en `monorepo/web/` e iniciar el frontend en `:3001` (`npm run dev`).

2. **Ejecución de la carga inicial (`npm run load`) y resultado esperado**:
   - Documentar el comando `npm run load` desde `monorepo/api/`, su carácter idempotente y el bloque exacto de resumen esperado sobre `data/productos.csv` (`120` filas leídas, `108` productos insertados en la primera corrida, `5` categorías, `17` subcategorías y las `14` filas con incidencias/advertencias detalladas).

3. **Variables de entorno**:
   - Aclarar explícitamente que los archivos `.env` están excluidos de Git y nunca se suben al repositorio, debiendo crearse a partir de `monorepo/api/.env.example` y `monorepo/web/.env.example`.
   - Incluir tablas descriptivas para las variables de backend (`PORT`, `DATABASE_URL`, `SEED_ADMIN_PASSWORD`, `SEED_MANAGER_PASSWORD`, `JWT_SECRET`, `WEB_ORIGIN`) y de frontend (`PORT`, `NEXT_PUBLIC_API_URL`).

4. **Usuarios de prueba y ejemplo de autenticación con `curl`**:
   - Tabla con `admin@prueba.local` (`Admin123!`, rol `admin` con permisos completos) y `manager@prueba.local` (`Manager123!`, rol `manager` de solo lectura).
   - Ejemplo práctico de `POST /auth/login` con `curl` mostrando la respuesta `{ "accessToken": "..." }` y su uso posterior en el header `Authorization: Bearer <token>`.

5. **Referencia de endpoints (incluido `/health`) y ejecución de pruebas**:
   - Tabla con todos los endpoints (`GET /health`, `POST /auth/login`, `GET /categories`, `GET /categories/:categoryCode/subcategories`, `GET /products`, `GET /products/:id`, `POST /products`, `PUT /products/:id`, `DELETE /products/:id`), indicando visibilidad/roles y códigos de estado principales (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `500`, `503`).
   - Comandos para ejecutar la suite de tests y validaciones (`npm test`, `npm run test:cov`, `npm run lint` y `npm run build`).

