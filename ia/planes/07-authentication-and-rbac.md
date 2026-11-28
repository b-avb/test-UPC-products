# Plan corto — Paso 7: Autenticación JWT (`HS256`) y autorización global por roles

1. **Dependencias, variables de entorno y validación global**:
   - Instalar `@nestjs/jwt@^11`, `class-validator` y `class-transformer` en `monorepo/api/`.
   - Agregar `JWT_SECRET` en `monorepo/api/.env` y `monorepo/api/.env.example`, exigiendo en el arranque que exista y no sea vacío (sin ningún valor por defecto en código).
   - Activar `ValidationPipe` global en `src/main.ts` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`).

2. **Arquitectura modular en `src/auth/` (archivos pequeños, funciones atómicas y retornos tempranos)**:
   - `src/auth/auth.constants.ts`: claves de metadatos (`IS_PUBLIC_KEY`, `ROLES_KEY`), algoritmo `HS256`, expiración `8h` y métodos HTTP de solo lectura (`GET`, `HEAD`, `OPTIONS`).
   - `src/auth/auth.types.ts`: tipos estrictos sin `any` (`JwtPayload` con `{ id, email, role }`, `AuthenticatedUser`, `AuthenticatedRequest`, `LoginResponse`).
   - `src/auth/dto/login.dto.ts`: `LoginDto` validando `email` y `password` (rechazando campos extra como tokens en el body).
   - `src/auth/decorators/`:
     - `public.decorator.ts` (`@Public()` para marcar únicamente `/auth/login` como público).
     - `roles.decorator.ts` (`@Roles(...)` para restricciones explícitas adicionales).
     - `current-user.decorator.ts` (`@CurrentUser()` tipado para inyectar el usuario autenticado en controladores).
   - `src/auth/guards/`:
     - `jwt-auth.guard.ts`: guard global (`APP_GUARD`) que permite rutas `@Public()`, extrae el token exclusivamente del header `Authorization: Bearer <token>`, verifica firma `HS256` con `JWT_SECRET` y adjunta `request.user`; responde `401` si falta, es inválido o expiró.
     - `roles.guard.ts`: guard global (`APP_GUARD`) ejecutado tras `JwtAuthGuard`; `admin` tiene acceso completo y `manager` solo puede ejecutar métodos de consulta (`GET`, `HEAD`, `OPTIONS`), respondiendo `403` si `manager` intenta crear, editar o eliminar (`POST`, `PUT`, `PATCH`, `DELETE`) o no cumple `@Roles(...)`.
   - `src/auth/auth.service.ts`: busca el usuario por `email`, compara `passwordHash` con `bcrypt.compare` (respondiendo `401` si no existe o no coincide) y firma `{ id, email, role }` con `HS256` y `expiresIn: '8h'`, devolviendo `{ accessToken }`.
   - `src/auth/auth.controller.ts`: expone `POST /auth/login` (`@Public()`, `200 OK`).
   - `src/auth/auth.module.ts`: registra `JwtModule.registerAsync` (leyendo `JWT_SECRET` de `ConfigService` y fallando si no está definido) y los dos `APP_GUARD` globales; se importa en `AppModule`.

3. **Pruebas de trazabilidad completa (`src/auth/auth.spec.ts`)**:
   - Login exitoso (`200`) verificando que `{ accessToken }` sea JWT `HS256`, contenga `{ id, email, role }` y tenga expiración exacta de `8` horas (`exp - iat === 28800`).
   - Fallo en arranque si `JWT_SECRET` falta o está vacío.
   - Respuesta `401` cuando el usuario no existe o la contraseña es incorrecta.
   - Respuesta `401` en endpoints protegidos cuando falta `Authorization: Bearer`, el token viene en el body en vez del header, o la firma es inválida.
   - Acceso permitido (`200`) en consultas (`GET`) tanto para `admin` como para `manager`.
   - Respuesta `403` cuando `manager` intenta `POST`, `PATCH`/`PUT` o `DELETE`, mientras `admin` sí puede ejecutarlos.
   - Ejecutar `eslint`, `npm run build` y `npm test` verificando todo en verde.

