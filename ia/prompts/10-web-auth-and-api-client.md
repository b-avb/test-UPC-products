# Prompt 10 — Cliente API único, autenticación y sesión en el frontend (`monorepo/web`)

## Prompt inicial
ahora vamos con el front en `/home/brayan/Documents/work/salvador/prueba-productos-UPC/monorepo/web` . Todo lo que ve el usuario en español y con tailwind, limpio y simple

1. un solo cliente para la api que toma la url de NEXT_PUBLIC_API_URL (http://localhost:3000) 
2. pantalla de login con email y contraseña
3. el token se guarda en localStorage para mantener la sesión entre recargas
4. si la api responde 401 se borra el token y vuelve al login
5. botón de cerrar sesión que borra el token y vuelve al login
6. las pantallas de productos solo se ven con sesión iniciada
7. el rol se lee del token solo para mostrar u ocultar opciones

## Aprobación
dale
