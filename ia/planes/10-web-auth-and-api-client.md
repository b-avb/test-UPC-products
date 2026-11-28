# Plan corto — Paso 10: Cliente API único, login, manejo de sesión y protección de rutas en `monorepo/web`

1. **Cliente HTTP único y tipado (`src/lib/api/`)**:
   - `src/lib/api/api.constants.ts`: obtiene y normaliza `NEXT_PUBLIC_API_URL` (`http://localhost:3000` desde `monorepo/web/.env`).
   - `src/lib/api/api.types.ts`: tipos estrictos sin `any` (`UserRole`, `SessionUser`, `LoginCredentials`, `LoginResponse`, `ApiClientError`).
   - `src/lib/api/api-client.ts`: cliente único centralizado (`get`, `post`, `put`, `delete`) que adjunta automáticamente `Authorization: Bearer <token>` desde `localStorage` y, ante cualquier respuesta `401` en peticiones autenticadas, borra el token, notifica el cierre de sesión y redirige a `/login`.

2. **Persistencia de token en `localStorage` y lectura de rol del JWT (`src/lib/auth/`)**:
   - `src/lib/auth/auth.constants.ts`: clave de `localStorage` y nombre de evento de expiración/`401`.
   - `src/lib/auth/token-storage.ts`: funciones atómicas seguras en SSR (`getStoredToken`, `setStoredToken`, `clearStoredToken`, `notifyUnauthorizedSession`).
   - `src/lib/auth/jwt-decoder.ts`: decodifica Base64URL del payload JWT con retornos tempranos para extraer `{ id, email, role, exp }`, descartar tokens vencidos y exponer `role` (`admin` | `manager`) exclusivamente para mostrar u ocultar opciones en la interfaz.

3. **Contexto de sesión, cabecera con cierre de sesión y guard de rutas (`src/context/` y `src/components/`)**:
   - `src/context/auth-context.tsx`: `AuthProvider` y hook `useAuth()` que restauran la sesión desde `localStorage` al recargar, ejecutan `login` contra `POST /auth/login`, escuchan eventos `401` del cliente API y exponen `logout` (borrando el token y redirigiendo a `/login`).
   - `src/components/auth/protected-route.tsx`: envuelve las pantallas de productos impidiendo que se rendericen sin sesión activa (redirigiendo a `/login`).
   - `src/components/layout/app-header.tsx`: barra superior limpia en Tailwind y español mostrando correo del usuario, etiqueta de rol (`Administrador` / `Gestor`) y botón **"Cerrar sesión"**.

4. **Pantallas en español con Tailwind limpio y simple (`src/app/`, sin adelantar el CRUD de productos)**:
   - `src/app/layout.tsx` y `src/app/globals.css`: idioma `es`, metadatos en español, estética limpia en Tailwind y provisión global de `AuthProvider`.
   - `src/app/page.tsx`: redirige a `/products` si hay sesión activa o a `/login` en caso contrario.
   - `src/app/login/page.tsx`: formulario limpio en español con correo y contraseña, manejo de carga, mensajes claros en español ante credenciales inválidas (`401`) y redirección a `/products` al autenticar.
   - `src/app/products/page.tsx`: vista base protegida de productos (solo accesible con sesión iniciada) conectada al header y mostrando visibilidad condicional de opciones según el rol leído del token (`admin` ve controles de gestión habilitados; `manager` solo modo consulta), lista para integrar la tabla y formularios de productos en el siguiente paso.

5. **Verificación**:
   - Ejecutar `npm run lint` y `npm run build` en `monorepo/web/` con Node 22 comprobando cero errores, cero advertencias y cero uso de `any`.

