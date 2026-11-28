# Plan corto — Paso 1: Estructura inicial del proyecto

1. **API en `monorepo/api/` (NestJS + TypeScript, Node 22)**:
   - Inicializar con `@nestjs/cli` (`--skip-git --strict`, gestor `npm` sobre Node `v22.20.0`).
   - Configurar `@nestjs/config` para cargar variables de entorno desde `monorepo/api/.env`.
   - Asegurar `strict: true` en TypeScript y `@typescript-eslint/no-explicit-any: "error"` en ESLint.
   - Exponer el servidor en el puerto `3000` (`Number(configService.get<string>('PORT') ?? 3000)`).
   - Crear `monorepo/api/.env` y `monorepo/api/.env.example` con `PORT=3000`.

2. **Frontend en `monorepo/web/` (Next.js App Router + TypeScript + Tailwind CSS + ESLint)**:
   - Inicializar con `create-next-app` (`--ts --tailwind --eslint --app --src-dir --disable-git --use-npm`).
   - Asegurar `@typescript-eslint/no-explicit-any: "error"` en ESLint y configurar los scripts `dev` y `start` en el puerto `3001` (`-p 3001`).
   - Crear `monorepo/web/.env` y `monorepo/web/.env.example` con `PORT=3001` y `NEXT_PUBLIC_API_URL=http://localhost:3000`.

3. **`.gitignore` en la raíz**:
   - Ignorar `node_modules/`, `.next/`, `dist/`, `coverage/` y `.env` / `.env.*` de forma recursiva en todo el repositorio (incluyendo `monorepo/api/` y `monorepo/web/`), manteniendo `!.env.example` visible para Git.

4. **Verificación**:
   - Ejecutar `lint`, `build` y tests en `monorepo/api/` y `monorepo/web/` con Node 22 comprobando cero errores y cero uso de `any`.
   - Comprobar que los puertos configurados (`3000` y `3001`) y las reglas de `.gitignore` funcionan según lo esperado.
