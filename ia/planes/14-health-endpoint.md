# Plan corto — Paso 14: Endpoint público `GET /health` con verificación `SELECT 1`

1. **Arquitectura modular en `monorepo/api/src/health/` (archivos pequeños, enums, funciones atómicas y retornos tempranos)**:
   - `src/health/health.types.ts`: enums `HealthStatus` (`Ok = 'ok'`, `Unavailable = 'unavailable'`) y `ComponentStatus` (`Up = 'up'`, `Down = 'down'`), más la interfaz `HealthCheckResponse { status, api, database }` sin usar `any`.
   - `src/health/health.service.ts`:
     - `isDatabaseReachable()`: ejecuta `await this.prisma.$queryRaw\`SELECT 1\`` devolviendo `true` si responde o `false` si lanza error.
     - `checkHealth()`: si la base responde retorna `{ status: HealthStatus.Ok, api: ComponentStatus.Up, database: ComponentStatus.Up }` (`200`); con guarda temprana, si no responde lanza `ServiceUnavailableException` (`503`) con `{ status: HealthStatus.Unavailable, api: ComponentStatus.Up, database: ComponentStatus.Down }`.
   - `src/health/health.controller.ts`: expone `GET /health` decorado con `@Public()` para que sea accesible sin token JWT.
   - `src/health/health.module.ts`: declara `HealthController` y `HealthService`, y se registra en `AppModule`.

2. **Pruebas de trazabilidad (`src/health/health.spec.ts`)**:
   - `GET /health` accesible públicamente sin header `Authorization`.
   - Responde `200` con `{ status: 'ok', api: 'up', database: 'up' }` ejecutando `SELECT 1` cuando la base responde.
   - Responde `503` con `{ status: 'unavailable', api: 'up', database: 'down' }` cuando falla `SELECT 1` (incluyendo `AllExceptionsFilter` activo para comprobar que respeta el `503`).
   - Ejecutar `eslint`, `npm run build` y `npm test` en `monorepo/api/` verificando todo en verde.

