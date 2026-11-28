# Plan corto — Paso 13: Limpieza de credenciales en `LoginPage` tras autenticar

1. **Reinicio de estado del formulario de login (`monorepo/web/src/app/login/page.tsx`)**:
   - Limpiar `email` (`''`), `password` (`''`) y `errorMessage` (`null`) inmediatamente después de que `await login(...)` finalice con éxito (evitando que `<Activity>` de Next.js 16 conserve los valores previos en memoria cuando el usuario cierre sesión y regrese a `/login`).

2. **Verificación**:
   - Ejecutar `npm run lint` y `npm run build` en `monorepo/web/` comprobando cero errores y cero advertencias.

